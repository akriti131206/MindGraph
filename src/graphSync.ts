import { supabase } from './supabaseClient';

export interface GraphSnapshot {
  knowledgeItems: any[];
  meshNodes: any[];
  meshWires: any[];
}

export async function loadGraphFromSupabase(userId: string): Promise<GraphSnapshot | null> {
  if (!userId) return null;
  try {
    const [itemsRes, nodesRes, edgesRes] = await Promise.all([
      supabase.from('knowledge_items').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      supabase.from('graph_nodes').select('*').eq('user_id', userId),
      supabase.from('graph_edges').select('*').eq('user_id', userId),
    ]);

    if (itemsRes.error || nodesRes.error || edgesRes.error) {
      return null;
    }

    const knowledgeItems = (itemsRes.data || []).map((row: any) => ({
      id: row.id,
      externalId: row.external_id || undefined,
      source: row.source || 'manual',
      type: row.source || 'note',
      title: row.title,
      category: row.category || 'General',
      summary: row.summary || '',
      content: row.content || '',
      tags: Array.isArray(row.tags) ? row.tags : [],
      author: row.author || '',
      url: row.url || '',
      createdAt: row.created_at || new Date().toISOString(),
    }));

    const meshNodes = (nodesRes.data || []).map((row: any) => ({
      id: row.id,
      externalId: row.external_id || undefined,
      type: row.type,
      label: row.label,
      x: Number(row.x) || 0,
      y: Number(row.y) || 0,
      data: row.data || {},
    }));

    const meshWires = (edgesRes.data || []).map((row: any) => ({
      id: row.id,
      source: row.source,
      target: row.target,
      color: row.color || '#E2E8F0',
      label: row.label || '',
    }));

    // Only override local state if Supabase already has saved graph data
    if (!knowledgeItems.length && !meshNodes.length && !meshWires.length) {
      return null;
    }

    return { knowledgeItems, meshNodes, meshWires };
  } catch {
    return null;
  }
}

export async function syncGraphToSupabase(userId: string, snapshot: GraphSnapshot): Promise<boolean> {
  if (!userId) return false;
  try {
    const now = new Date().toISOString();

    const itemRows = (snapshot.knowledgeItems || []).map((item: any) => ({
      id: String(item.id),
      user_id: userId,
      external_id: String(item.externalId || ''),
      source: String(item.source || item.type || 'manual'),
      title: String(item.title || 'Untitled'),
      category: String(item.category || 'General'),
      summary: String(item.summary || ''),
      content: String(item.content || ''),
      tags: Array.isArray(item.tags) ? item.tags.map(String) : [],
      author: String(item.author || ''),
      url: String(item.url || ''),
      created_at: item.createdAt || now,
      updated_at: now,
    }));

    const nodeRows = (snapshot.meshNodes || []).map((node: any) => ({
      id: String(node.id),
      user_id: userId,
      external_id: String(node.externalId || ''),
      type: String(node.type || 'CONCEPT'),
      label: String(node.label || 'Node'),
      x: Number(node.x) || 0,
      y: Number(node.y) || 0,
      data: node.data || {},
      updated_at: now,
    }));

    const edgeRows = (snapshot.meshWires || []).map((wire: any) => ({
      id: String(wire.id),
      user_id: userId,
      source: String(wire.source),
      target: String(wire.target),
      color: String(wire.color || '#E2E8F0'),
      label: String(wire.label || ''),
    }));

    if (itemRows.length) {
      const { error } = await supabase.from('knowledge_items').upsert(itemRows, { onConflict: 'user_id,id' });
      if (error) return false;
    }
    if (nodeRows.length) {
      const { error } = await supabase.from('graph_nodes').upsert(nodeRows, { onConflict: 'user_id,id' });
      if (error) return false;
    }
    if (edgeRows.length) {
      const { error } = await supabase.from('graph_edges').upsert(edgeRows, { onConflict: 'user_id,id' });
      if (error) return false;
    }

    return true;
  } catch {
    return false;
  }
}

export async function deleteGraphRecord(
  table: 'knowledge_items' | 'graph_nodes' | 'graph_edges',
  userId: string,
  id: string
): Promise<void> {
  if (!userId || !id) return;
  try {
    await supabase.from(table).delete().eq('user_id', userId).eq('id', id);
  } catch {
    // Ignore if schema is not applied yet
  }
}
