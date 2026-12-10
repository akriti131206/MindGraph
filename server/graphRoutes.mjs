const STOP_WORDS = new Set([
  'about', 'after', 'again', 'against', 'all', 'also', 'and', 'any', 'are', 'because',
  'been', 'before', 'being', 'between', 'both', 'but', 'can', 'could', 'did', 'does',
  'doing', 'down', 'during', 'each', 'few', 'for', 'from', 'further', 'had', 'has',
  'have', 'having', 'here', 'how', 'into', 'its', 'just', 'more', 'most', 'not', 'now',
  'off', 'once', 'only', 'other', 'our', 'out', 'over', 'own', 'same', 'she', 'should',
  'some', 'such', 'than', 'that', 'the', 'their', 'them', 'then', 'there', 'these',
  'they', 'this', 'those', 'through', 'too', 'under', 'until', 'very', 'was', 'were',
  'what', 'when', 'where', 'which', 'while', 'who', 'whom', 'why', 'will', 'with', 'you',
]);

function extractKeywords(text = '') {
  const words = String(text)
    .toLowerCase()
    .split(/[^a-z0-9_+-]+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  return [...new Set(words)];
}

function scoreMatch(queryTokens, item) {
  const title = String(item.title || item.label || '').toLowerCase();
  const category = String(item.category || item.data?.category || '').toLowerCase();
  const tags = Array.isArray(item.tags) ? item.tags.join(' ').toLowerCase() : '';
  const body = `${item.summary || ''} ${item.content || ''} ${item.data?.description || ''}`.toLowerCase();
  let score = 0;
  for (const t of queryTokens) {
    if (title.includes(t)) score += 5;
    if (category.includes(t)) score += 3;
    if (tags.includes(t)) score += 4;
    if (body.includes(t)) score += 1;
  }
  return score;
}

function collectGraphNeighborhood(seedIds, nodes, edges, maxHops = 2, maxNodes = 14) {
  const adj = new Map();
  for (const e of edges) {
    if (!adj.has(e.source)) adj.set(e.source, []);
    if (!adj.has(e.target)) adj.set(e.target, []);
    adj.get(e.source).push(e.target);
    adj.get(e.target).push(e.source);
  }

  const visited = new Map();
  const queue = [];
  for (const id of seedIds) {
    if (!visited.has(id)) {
      visited.set(id, 0);
      queue.push(id);
    }
  }

  let head = 0;
  while (head < queue.length && visited.size < maxNodes) {
    const curr = queue[head++];
    const hop = visited.get(curr);
    if (hop >= maxHops) continue;
    for (const nextId of adj.get(curr) || []) {
      if (!visited.has(nextId)) {
        visited.set(nextId, hop + 1);
        queue.push(nextId);
        if (visited.size >= maxNodes) break;
      }
    }
  }

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  return [...visited.entries()]
    .map(([id, hop]) => ({ node: nodeMap.get(id), hop }))
    .filter((entry) => Boolean(entry.node));
}

async function getUserLlmKey(supabaseAdmin, userId) {
  if (process.env.GEMINI_API_KEY) {
    return { provider: 'gemini', apiKey: process.env.GEMINI_API_KEY };
  }
  if (process.env.OPENAI_API_KEY) {
    return { provider: 'openai', apiKey: process.env.OPENAI_API_KEY };
  }
  if (!supabaseAdmin || !userId) return null;

  try {
    const { data } = await supabaseAdmin
      .from('user_secrets')
      .select('key_name, key_value, provider')
      .eq('user_id', userId);
    for (const row of data || []) {
      const p = String(row.provider || '').toLowerCase();
      const n = String(row.key_name || '').toLowerCase();
      if (p.includes('gemini') || n.includes('gemini')) {
        return { provider: 'gemini', apiKey: row.key_value };
      }
      if (p.includes('openai') || n.includes('openai')) {
        return { provider: 'openai', apiKey: row.key_value };
      }
    }
  } catch {
    // Ignore secret lookup errors
  }
  return null;
}

async function callLlmWithContext({ provider, apiKey, question, contextText }) {
  const systemPrompt =
    'You are MindGraph AI, a concise knowledge-graph assistant. Answer using only the connected graph nodes and knowledge items provided. Cite node/item titles in bold when referencing them.';
  const userPrompt = `Connected Knowledge Graph Context:\n${contextText}\n\nQuestion: ${question}`;

  if (provider === 'gemini') {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 700 },
        }),
      }
    );
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'Gemini API error');
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Empty response from Gemini');
    return text;
  }

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.3,
      max_tokens: 700,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.message || 'OpenAI API error');
  const text = json?.choices?.[0]?.message?.content;
  if (!text) throw new Error('Empty response from OpenAI');
  return text;
}

export function registerGraphRoutes(app, { supabaseAdmin, requireUser }) {
  // 1. Ingest an external or manual item with external_id deduplication + auto-wiring
  app.post('/api/graph/ingest', async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;

    const {
      source = 'manual',
      externalId = '',
      title = 'Untitled',
      category = 'General',
      summary = '',
      content = '',
      tags = [],
      url = '',
    } = req.body || {};

    const cleanExtId = String(externalId || '').trim();
    const now = new Date().toISOString();
    let itemId = `k-${Date.now()}`;

    if (cleanExtId) {
      const { data: existing } = await supabaseAdmin
        .from('knowledge_items')
        .select('id')
        .eq('user_id', user.id)
        .eq('source', source)
        .eq('external_id', cleanExtId)
        .maybeSingle();
      if (existing?.id) itemId = existing.id;
    }

    const itemRow = {
      id: itemId,
      user_id: user.id,
      external_id: cleanExtId,
      source: String(source),
      title: String(title),
      category: String(category),
      summary: String(summary),
      content: String(content),
      tags: Array.isArray(tags) ? tags.map(String) : [],
      url: String(url),
      updated_at: now,
    };

    const { error: itemErr } = await supabaseAdmin
      .from('knowledge_items')
      .upsert(itemRow, { onConflict: 'user_id,id' });
    if (itemErr) return res.status(500).json({ error: itemErr.message });

    const nodeId = cleanExtId ? `n-${source}-${cleanExtId}` : `n-${itemId}`;
    const { data: existingNodes } = await supabaseAdmin
      .from('graph_nodes')
      .select('*')
      .eq('user_id', user.id);

    const existingNode = (existingNodes || []).find((n) => n.id === nodeId);
    const count = (existingNodes || []).length;
    const nodeRow = {
      id: nodeId,
      user_id: user.id,
      external_id: cleanExtId,
      type: source === 'drive' ? 'PDF_INPUT' : source === 'github' ? 'WEB_INPUT' : 'NOTE_INPUT',
      label: String(title),
      x: existingNode ? existingNode.x : 120 + (count % 4) * 280,
      y: existingNode ? existingNode.y : 90 + Math.floor(count / 4) * 180,
      data: {
        category,
        description: summary || content.slice(0, 160),
        source,
        url,
        tags: itemRow.tags,
      },
      updated_at: now,
    };

    const { error: nodeErr } = await supabaseAdmin
      .from('graph_nodes')
      .upsert(nodeRow, { onConflict: 'user_id,id' });
    if (nodeErr) return res.status(500).json({ error: nodeErr.message });

    // Auto-wire up to 3 related nodes by category or shared keywords
    const newKeywords = new Set(extractKeywords(`${title} ${category} ${itemRow.tags.join(' ')} ${summary}`));
    const candidates = (existingNodes || [])
      .filter((n) => n.id !== nodeId)
      .map((n) => {
        const nCat = String(n.data?.category || '').toLowerCase();
        const nWords = extractKeywords(`${n.label} ${nCat} ${n.data?.description || ''}`);
        let overlap = nCat && nCat === category.toLowerCase() ? 2 : 0;
        for (const w of nWords) if (newKeywords.has(w)) overlap += 1;
        return { node: n, overlap };
      })
      .filter((c) => c.overlap >= 2)
      .sort((a, b) => b.overlap - a.overlap)
      .slice(0, 3);

    const newEdges = [];
    for (const c of candidates) {
      const edgeRow = {
        id: `w-auto-${nodeId}-${c.node.id}`,
        user_id: user.id,
        source: nodeId,
        target: c.node.id,
        color: '#38BDF8',
        label: 'auto-linked',
      };
      const { error: edgeErr } = await supabaseAdmin
        .from('graph_edges')
        .upsert(edgeRow, { onConflict: 'user_id,source,target' });
      if (!edgeErr) newEdges.push(edgeRow);
    }

    res.json({ item: itemRow, node: nodeRow, newEdges });
  });

  // 2. GraphRAG "Ask MindGraph" (1-2 hop neighborhood traversal + server-side LLM)
  app.post('/api/graph/ask', async (req, res) => {
    const { question = '', focusNodeId = '', items = [], nodes = [], wires = [] } = req.body || {};
    const q = String(question || '').trim();
    if (!q) return res.status(400).json({ error: 'Question is required' });

    // Optional auth: if Bearer token is present, also check user_secrets & DB
    let userId = null;
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (token && supabaseAdmin) {
      const { data } = await supabaseAdmin.auth.getUser(token);
      userId = data?.user?.id || null;
    }

    const tokens = extractKeywords(q);
    const rankedItems = (items || [])
      .map((item) => ({ item, score: scoreMatch(tokens, item) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((x) => x.item);

    const rankedNodes = (nodes || [])
      .map((node) => ({ node, score: scoreMatch(tokens, node) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((x) => x.node);

    const seedIds = [
      ...(focusNodeId ? [focusNodeId] : []),
      ...rankedNodes.map((n) => n.id),
    ];

    const neighborhood = collectGraphNeighborhood(seedIds, nodes || [], wires || [], 2, 12);
    const contextLines = [
      ...neighborhood.map(
        ({ node, hop }) =>
          `[Graph Node | hop=${hop} | type=${node.type}] ${node.label} (${node.data?.category || 'General'}): ${node.data?.description || ''}`
      ),
      ...rankedItems.map(
        (it) =>
          `[Knowledge Item | source=${it.source || it.type || 'note'}] ${it.title} (${it.category}): ${it.summary || ''} ${(it.content || '').slice(0, 400)}`
      ),
    ];

    const contextText = contextLines.length
      ? contextLines.join('\n')
      : 'No matching nodes or knowledge items found in the current workspace.';

    const llm = await getUserLlmKey(supabaseAdmin, userId);
    if (llm) {
      try {
        const answer = await callLlmWithContext({
          provider: llm.provider,
          apiKey: llm.apiKey,
          question: q,
          contextText,
        });
        return res.json({
          answer,
          mode: `ai-graphrag (${llm.provider})`,
          hopsUsed: 2,
          matchedNodeCount: neighborhood.length,
          sources: rankedItems.map((i) => ({ id: i.id, title: i.title, category: i.category })),
        });
      } catch (err) {
        return res.status(502).json({ error: err?.message || 'LLM call failed' });
      }
    }

    // Fallback: GraphRAG neighborhood summary when no LLM API key is set yet
    const summaryList = [
      ...neighborhood.slice(0, 4).map(({ node, hop }) => `• **${node.label}** (hop ${hop}, ${node.data?.category || node.type})`),
      ...rankedItems.slice(0, 3).map((i) => `• **${i.title}** (${i.category}): ${i.summary || 'Saved note'}`),
    ];

    res.json({
      answer:
        summaryList.length > 0
          ? `GraphRAG traversed **${neighborhood.length} connected nodes** and **${rankedItems.length} knowledge items**:\n\n${summaryList.join('\n')}\n\n*Tip: Add a \`GEMINI_API_KEY\` or \`OPENAI_API_KEY\` in \`.env\` (or Developer & Git → Secret Key Vault) to enable full AI synthesis.*`
          : `No matching nodes or items found for "${q}". Try adding a note or importing from Google Drive / GitHub first.`,
      mode: 'graphrag-local',
      hopsUsed: 2,
      matchedNodeCount: neighborhood.length,
      sources: rankedItems.map((i) => ({ id: i.id, title: i.title, category: i.category })),
    });
  });

  // 3. Cross-Source Suggested Knowledge Bridges
  app.get('/api/graph/bridges', async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;

    const [{ data: nodes }, { data: edges }] = await Promise.all([
      supabaseAdmin.from('graph_nodes').select('*').eq('user_id', user.id),
      supabaseAdmin.from('graph_edges').select('source, target').eq('user_id', user.id),
    ]);

    const connected = new Set();
    for (const e of edges || []) {
      connected.add(`${e.source}::${e.target}`);
      connected.add(`${e.target}::${e.source}`);
    }

    const list = nodes || [];
    const bridges = [];
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      const kwA = new Set(extractKeywords(`${a.label} ${a.data?.category || ''} ${a.data?.description || ''}`));
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (connected.has(`${a.id}::${b.id}`)) continue;
        const kwB = extractKeywords(`${b.label} ${b.data?.category || ''} ${b.data?.description || ''}`);
        const shared = kwB.filter((w) => kwA.has(w));
        if (shared.length >= 2) {
          bridges.push({
            sourceId: a.id,
            sourceLabel: a.label,
            targetId: b.id,
            targetLabel: b.label,
            sharedKeywords: shared.slice(0, 4),
          });
        }
      }
    }

    res.json({ bridges: bridges.slice(0, 10) });
  });

  // 4. Read-Only Graph Query API
  app.get('/api/graph/query', async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;

    const q = String(req.query.q || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim().toLowerCase();
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));

    const [{ data: items }, { data: nodes }, { data: edges }] = await Promise.all([
      supabaseAdmin.from('knowledge_items').select('*').eq('user_id', user.id).limit(200),
      supabaseAdmin.from('graph_nodes').select('*').eq('user_id', user.id).limit(200),
      supabaseAdmin.from('graph_edges').select('*').eq('user_id', user.id).limit(400),
    ]);

    const filterFn = (row) => {
      const text = `${row.title || row.label || ''} ${row.summary || ''} ${row.data?.description || ''}`.toLowerCase();
      const cat = String(row.category || row.data?.category || '').toLowerCase();
      if (q && !text.includes(q)) return false;
      if (category && cat !== category) return false;
      return true;
    };

    res.json({
      items: (items || []).filter(filterFn).slice(0, limit),
      nodes: (nodes || []).filter(filterFn).slice(0, limit),
      edges: edges || [],
    });
  });
}
