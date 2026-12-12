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

  // 5. Fetch & harvest clean text from a URL for URL_INPUT / Web Portal Harvester nodes
  app.post('/api/graph/fetch-url', async (req, res) => {
    const rawUrl = String(req.body?.url || '').trim();
    if (!rawUrl) return res.status(400).json({ error: 'URL is required' });

    try {
      const harvested = await fetchAndExtractUrl(rawUrl);
      res.json(harvested);
    } catch (err) {
      res.status(422).json({ error: err?.message || 'Failed to fetch URL' });
    }
  });

  // 6. Execute Galaxy Mesh Pipeline (real URL harvesting, AI/NLP extraction, summarization, vector resonance, & concept linking)
  app.post('/api/graph/execute-pipeline', async (req, res) => {
    const {
      sourceNodes = [],
      wires = [],
      allNodes = [],
    } = req.body || {};

    if (!Array.isArray(sourceNodes) || sourceNodes.length === 0) {
      return res.status(400).json({ error: 'At least one source node is required' });
    }

    // Optional auth: resolve userId for user_secrets LLM key & Supabase persistence
    let userId = null;
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (token && supabaseAdmin) {
      try {
        const { data } = await supabaseAdmin.auth.getUser(token);
        userId = data?.user?.id || null;
      } catch {
        // Ignore invalid token; pipeline still works in local/NLP mode
      }
    }

    const nodeMap = new Map((allNodes || []).map((n) => [n.id, n]));
    const adj = new Map();
    for (const w of wires || []) {
      const src = w.source || w.from;
      const tgt = w.target || w.to;
      if (!src || !tgt) continue;
      if (!adj.has(src)) adj.set(src, []);
      adj.get(src).push(tgt);
    }

    // Collect downstream effect nodes reachable from sourceNodes
    const visited = new Set(sourceNodes.map((n) => n.id));
    const queue = [...visited];
    const energizedEffects = [];
    while (queue.length > 0) {
      const curr = queue.shift();
      for (const nextId of adj.get(curr) || []) {
        if (visited.has(nextId)) continue;
        visited.add(nextId);
        queue.push(nextId);
        const node = nodeMap.get(nextId);
        if (node && String(node.type || '').startsWith('EFFECT_')) {
          energizedEffects.push(node);
        }
      }
    }

    // Gather & enrich source text (harvesting URL_INPUTs if needed)
    const sourceUpdates = {};
    const combinedTexts = [];
    const logs = [];

    for (const src of sourceNodes) {
      const d = src.data || {};
      let text = String(d.content || d.snippet || d.description || '').trim();
      let title = String(d.title || src.label || 'Untitled');

      if (src.type === 'URL_INPUT' && !d.content && d.url) {
        try {
          const harvested = await fetchAndExtractUrl(d.url);
          title = harvested.title || title;
          text = `${harvested.description}\n${harvested.content}`.trim();
          sourceUpdates[src.id] = {
            title,
            description: harvested.description,
            content: harvested.content,
            extractedConcepts: harvested.keywords.slice(0, 4),
          };
          logs.push(`🌐 Harvested "${title}" (${harvested.content.length} chars) from URL.`);
        } catch (err) {
          logs.push(`⚠️ URL harvest skipped for ${d.url}: ${err?.message || 'fetch error'}`);
        }
      }

      const fallbackText = `${title}. ${d.fileName || ''} ${d.category || ''} ${text}`.trim();
      combinedTexts.push(fallbackText);
    }

    const combinedText = combinedTexts.join('\n\n').slice(0, 12000);
    const maxDepth = Math.max(
      3,
      ...energizedEffects
        .filter((n) => n.type === 'EFFECT_EXTRACT')
        .map((n) => Number(n.data?.depth) || 3)
    );
    const summarizeNode = energizedEffects.find((n) => n.type === 'EFFECT_SUMMARIZE');
    const summaryMode = summarizeNode?.data?.mode || 'Concise';

    // Run AI pipeline if user/server has Gemini or OpenAI key, else deterministic NLP
    const llm = await getUserLlmKey(supabaseAdmin, userId);
    let aiResult = null;
    let mode = 'nlp-local';

    if (llm && combinedText.length > 10) {
      try {
        aiResult = await runAiMeshPipeline({
          provider: llm.provider,
          apiKey: llm.apiKey,
          sourceText: combinedText,
          depth: maxDepth,
          summaryMode,
        });
        mode = `ai-pipeline (${llm.provider})`;
      } catch (err) {
        logs.push(`⚠️ LLM fallback to local NLP: ${err?.message || 'API error'}`);
      }
    }

    const extractedConcepts =
      aiResult?.concepts?.length
        ? aiResult.concepts
        : extractSalientConcepts(combinedText, maxDepth);

    const generatedSummary =
      aiResult?.summary || buildExtractiveSummary(combinedText, summaryMode);

    const effectOutputs = {};
    const spawnedNodes = [];
    const spawnedWires = [];
    const existingLabels = new Set((allNodes || []).map((n) => String(n.label || '').toLowerCase()));

    for (const eff of energizedEffects) {
      if (eff.type === 'EFFECT_EXTRACT') {
        const count = Number(eff.data?.depth) || 3;
        const picked = extractedConcepts.slice(0, count);
        effectOutputs[eff.id] = {
          output: picked.length ? `Extracted: ${picked.join(', ')}` : 'No salient concepts found',
          concepts: picked,
        };
        logs.push(`🧠 Concept Extractor (${eff.label}): ${picked.join(', ') || 'none'}`);
      } else if (eff.type === 'EFFECT_SUMMARIZE') {
        const m = eff.data?.mode || 'Concise';
        effectOutputs[eff.id] = {
          output: `[${m}] ${generatedSummary}`,
          summary: generatedSummary,
        };
        logs.push(`📝 Neural Summarizer [${m}] synthesized ${generatedSummary.length} chars.`);
      } else if (eff.type === 'EFFECT_VECTOR') {
        const resonance = computeTopResonance(combinedText, allNodes, new Set(sourceNodes.map((s) => s.id)));
        effectOutputs[eff.id] = {
          output: resonance.bestNode
            ? `${Math.round(resonance.score * 100)}% resonance → ${resonance.bestNode.label}`
            : `Encoded ${extractKeywords(combinedText).length} semantic dimensions`,
          resonance,
        };
        logs.push(`📡 Vector Embedder: ${effectOutputs[eff.id].output}`);
      } else if (eff.type === 'EFFECT_LINK') {
        const threshold = Number(eff.data?.threshold) || 0.75;
        const candidate = extractedConcepts.find((c) => !existingLabels.has(c.toLowerCase()));
        if (candidate) {
          existingLabels.add(candidate.toLowerCase());
          const newStarId = `star-api-${Date.now()}-${spawnedNodes.length}`;
          const newStar = {
            id: newStarId,
            type: 'CONCEPT',
            label: candidate,
            x: (Number(eff.x) || 400) + 310,
            y: (Number(eff.y) || 200) + (spawnedNodes.length * 90 - 40),
            data: {
              category: sourceNodes[0]?.data?.category || 'Artificial Intelligence',
              description: generatedSummary.slice(0, 200) || `Discovered via Galaxy Mesh (${mode}).`,
            },
          };
          const newWire = {
            id: `w-api-${eff.id}-${newStarId}`,
            source: eff.id,
            target: newStarId,
            color: '#38BDF8',
            label: mode,
          };
          spawnedNodes.push(newStar);
          spawnedWires.push(newWire);
          effectOutputs[eff.id] = {
            output: `Linked "${candidate}" (≥${Math.round(threshold * 100)}%)`,
          };
          logs.push(`✨ Constellation Linker spawned "${candidate}" & wired to ${eff.label}.`);
        } else {
          effectOutputs[eff.id] = {
            output: `All ${extractedConcepts.length} concepts already in constellation`,
          };
        }
      }
    }

    // Persist spawned Concept Stars & wires to Supabase when authenticated
    if (userId && supabaseAdmin && (spawnedNodes.length || spawnedWires.length)) {
      const now = new Date().toISOString();
      if (spawnedNodes.length) {
        await supabaseAdmin.from('graph_nodes').upsert(
          spawnedNodes.map((n) => ({
            id: n.id,
            user_id: userId,
            external_id: '',
            type: n.type,
            label: n.label,
            x: n.x,
            y: n.y,
            data: n.data || {},
            updated_at: now,
          })),
          { onConflict: 'user_id,id' }
        );
      }
      if (spawnedWires.length) {
        await supabaseAdmin.from('graph_edges').upsert(
          spawnedWires.map((w) => ({
            id: w.id,
            user_id: userId,
            source: w.source,
            target: w.target,
            color: w.color,
            label: w.label,
          })),
          { onConflict: 'user_id,source,target' }
        );
      }
    }

    res.json({
      mode,
      energizedCount: sourceNodes.length + energizedEffects.length,
      extractedConcepts,
      summary: generatedSummary,
      sourceUpdates,
      effectOutputs,
      spawnedNodes,
      spawnedWires,
      logs,
    });
  });
}

async function fetchAndExtractUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL format');
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Only http:// and https:// URLs are supported');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(parsed.toString(), {
      signal: controller.signal,
      headers: { 'User-Agent': 'MindGraph-Harvester/1.0' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
    const cleaned = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const title = (titleMatch?.[1] || parsed.hostname).replace(/\s+/g, ' ').trim();
    const description = (descMatch?.[1] || cleaned.slice(0, 220)).trim();
    const content = cleaned.slice(0, 4500);
    const keywords = extractSalientConcepts(`${title} ${description} ${content}`, 6);
    return { url: parsed.toString(), title, description, content, keywords };
  } finally {
    clearTimeout(timer);
  }
}

function extractSalientConcepts(text, limit = 5) {
  const counts = new Map();
  for (const w of extractKeywords(text)) {
    if (w.length < 4 || /^\d+$/.test(w)) continue;
    counts.set(w, (counts.get(w) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([w]) => w.charAt(0).toUpperCase() + w.slice(1));
}

function buildExtractiveSummary(text, mode = 'Concise') {
  const sentences = String(text || '')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20);
  if (!sentences.length) return String(text || '').slice(0, 180) || 'No content to summarize.';
  if (mode === 'Bullet') {
    return sentences.slice(0, 3).map((s) => `• ${s.slice(0, 110)}`).join(' ');
  }
  if (mode === 'Technical') {
    return sentences.slice(0, 2).join(' ').slice(0, 260);
  }
  return sentences[0].slice(0, 180);
}

function computeTopResonance(sourceText, allNodes, excludeIds) {
  const srcKw = new Set(extractKeywords(sourceText));
  if (!srcKw.size) return { score: 0, bestNode: null };
  let bestNode = null;
  let bestScore = 0;
  for (const n of allNodes || []) {
    if (excludeIds.has(n.id) || String(n.type || '').startsWith('EFFECT_')) continue;
    const nKw = new Set(extractKeywords(`${n.label} ${n.data?.category || ''} ${n.data?.description || ''}`));
    if (!nKw.size) continue;
    let shared = 0;
    for (const w of srcKw) if (nKw.has(w)) shared++;
    const union = srcKw.size + nKw.size - shared;
    const score = union > 0 ? shared / union : 0;
    if (score > bestScore) {
      bestScore = score;
      bestNode = { id: n.id, label: n.label };
    }
  }
  return { score: bestScore, bestNode };
}

async function runAiMeshPipeline({ provider, apiKey, sourceText, depth, summaryMode }) {
  const prompt = `Analyze the following knowledge source and respond ONLY with valid JSON (no markdown fences):
{
  "concepts": ["Up to ${depth} concise 1-3 word concept titles"],
  "summary": "A ${summaryMode.toLowerCase()} summary in 1-2 sentences"
}

Source:
${sourceText.slice(0, 6000)}`;

  let raw = '';
  if (provider === 'gemini') {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 400 },
        }),
      }
    );
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'Gemini error');
    raw = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  } else {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.2,
        max_tokens: 400,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || 'OpenAI error');
    raw = json?.choices?.[0]?.message?.content || '';
  }

  const cleaned = raw.replace(/```json|```/gi, '').trim();
  const parsed = JSON.parse(cleaned);
  return {
    concepts: Array.isArray(parsed.concepts) ? parsed.concepts.map(String).slice(0, depth) : [],
    summary: typeof parsed.summary === 'string' ? parsed.summary : '',
  };
}
