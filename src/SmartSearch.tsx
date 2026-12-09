import React, { useState, useMemo, useEffect } from 'react';
import type { SubjectItem } from './SubjectManager';

// Semantic concept clusters for conceptual matching when different terminology is used
const SEMANTIC_CLUSTERS: string[][] = [
  ['universe', 'expand', 'expansion', 'cosmology', 'dark energy', 'hubble', 'big bang', 'space', 'astrophysics', 'galaxy', 'cosmos', 'relativity'],
  ['ai', 'artificial intelligence', 'machine learning', 'deep learning', 'neural', 'transformer', 'llm', 'model', 'training', 'intelligence'],
  ['computer', 'systems', 'algorithm', 'data structure', 'operating system', 'database', 'software', 'architecture', 'backend', 'distributed'],
  ['quantum', 'qubit', 'superposition', 'entanglement', 'physics', 'mechanics', 'particle', 'photon'],
  ['robotics', 'robot', 'autonomous', 'sensor', 'actuator', 'control', 'kinematics'],
  ['startup', 'business', 'entrepreneurship', 'product', 'market', 'strategy', 'growth', 'founder'],
  ['security', 'cybersecurity', 'encryption', 'auth', 'token', 'vault', 'privacy', 'vulnerability'],
  ['math', 'mathematics', 'calculus', 'linear algebra', 'probability', 'statistics', 'geometry'],
];

const expandSemanticTokens = (tokens: string[]): string[] => {
  const expanded = new Set<string>(tokens);
  tokens.forEach((t) => {
    SEMANTIC_CLUSTERS.forEach((cluster) => {
      if (cluster.some((term) => term.includes(t) || t.includes(term))) {
        cluster.forEach((term) => expanded.add(term));
      }
    });
  });
  return Array.from(expanded);
};

interface SmartSearchProps {
  initialQuery?: string;
  onClearInitial?: () => void;
  knowledgeItems: any[];
  meshNodes: any[];
  subjects: SubjectItem[];
  collections: any[];
  searchHistory: string[];
  onAddSearchHistory: (q: string) => void;
  onClearSearchHistory: () => void;
  onOpenDoc: (item: any) => void;
  onMoveItemSubject: (itemId: string, newSubject: string) => void;
  onAddToCollection: (collectionId: string, itemId: string) => void;
  onConnectItems: (sourceItem: any, targetItem: any) => void;
  onNavigateMesh?: () => void;
}

export const SmartSearch: React.FC<SmartSearchProps> = ({
  initialQuery,
  onClearInitial,
  knowledgeItems,
  meshNodes,
  subjects,
  collections,
  searchHistory,
  onAddSearchHistory,
  onClearSearchHistory,
  onOpenDoc,
  onMoveItemSubject,
  onAddToCollection,
  onConnectItems,
  onNavigateMesh,
}) => {
  const [query, setQuery] = useState(initialQuery || '');
  const [mode, setMode] = useState<'semantic' | 'keyword'>('semantic');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [subcatFilter, setSubcatFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'relevant' | 'recent'>('relevant');
  const [dateRange, setDateRange] = useState<'all' | 'today' | '7d' | '30d'>('all');
  const [connectSource, setConnectSource] = useState<any | null>(null);
  const [collectionPickerId, setCollectionPickerId] = useState<string | null>(null);

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      onAddSearchHistory(initialQuery);
      onClearInitial?.();
    }
  }, [initialQuery]);

  // Dynamic list of all subjects & subcategories from Subject Management + existing items
  const allSubjectNames = useMemo(() => {
    const set = new Set<string>();
    subjects.forEach((s) => set.add(s.name));
    knowledgeItems.forEach((i) => i.category && set.add(i.category));
    meshNodes.forEach((n) => n.data?.category && set.add(n.data.category));
    return Array.from(set);
  }, [subjects, knowledgeItems, meshNodes]);

  const allSubcategories = useMemo(() => {
    const set = new Set<string>();
    subjects.forEach((s) => {
      if (subjectFilter === 'All' || s.name === subjectFilter) {
        (s.subcategories || []).forEach((sub) => set.add(sub));
      }
    });
    return Array.from(set);
  }, [subjects, subjectFilter]);

  // Unified ecosystem records: Knowledge Items + Concepts from Mesh Nodes
  const ecosystemItems = useMemo(() => {
    const docs = knowledgeItems.map((it) => ({
      ...it,
      _kind: 'knowledge',
      _date: it.createdAt || new Date().toISOString(),
    }));
    const concepts = meshNodes
      .filter((n) => n.type === 'concept' || n.type === 'ai' || n.type === 'synthesis')
      .map((n) => ({
        id: n.id,
        title: n.label,
        category: n.data?.category || 'General',
        sourceType: 'Concept',
        summary: n.data?.description || 'Concept node in Galaxy Mesh',
        content: n.data?.description || '',
        tags: ['concept', n.type],
        createdAt: new Date().toISOString(),
        _kind: 'concept',
        _date: new Date().toISOString(),
      }));
    return [...docs, ...concepts];
  }, [knowledgeItems, meshNodes]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rawTokens = q.split(/\W+/).filter((t) => t.length > 1);
    const semanticTokens = mode === 'semantic' ? expandSemanticTokens(rawTokens) : rawTokens;
    const now = Date.now();

    const filtered = ecosystemItems.filter((item) => {
      if (subjectFilter !== 'All' && item.category !== subjectFilter) return false;

      if (subcatFilter !== 'All') {
        const subLower = subcatFilter.toLowerCase();
        const hay = `${item.title} ${item.summary} ${item.content} ${(item.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(subLower)) return false;
      }

      if (typeFilter !== 'All') {
        const st = (item.sourceType || '').toLowerCase();
        if (typeFilter === 'Notes' && st !== 'note') return false;
        if (typeFilter === 'PDFs' && st !== 'pdf') return false;
        if (typeFilter === 'Articles' && st !== 'url' && st !== 'article') return false;
        if (typeFilter === 'Concepts' && st !== 'concept') return false;
      }

      if (dateRange !== 'all') {
        const ageDays = (now - new Date(item._date).getTime()) / (1000 * 60 * 60 * 24);
        if (dateRange === 'today' && ageDays > 1) return false;
        if (dateRange === '7d' && ageDays > 7) return false;
        if (dateRange === '30d' && ageDays > 30) return false;
      }

      return true;
    });

    const scored = filtered
      .map((item) => {
        if (!q) return { item, score: 100 };

        const title = (item.title || '').toLowerCase();
        const summary = (item.summary || '').toLowerCase();
        const content = (item.content || '').toLowerCase();
        const tags = (item.tags || []).join(' ').toLowerCase();
        const subj = (item.category || '').toLowerCase();
        const subjObj = subjects.find((s) => s.name.toLowerCase() === subj);
        const subcats = (subjObj?.subcategories || []).join(' ').toLowerCase();
        const fullHay = `${title} ${summary} ${content} ${tags} ${subj} ${subcats}`;

        if (mode === 'keyword') {
          let score = 0;
          if (title.includes(q)) score += 50;
          if (tags.includes(q) || subj.includes(q) || subcats.includes(q)) score += 30;
          if (summary.includes(q) || content.includes(q)) score += 25;
          if (score === 0 && rawTokens.length > 0 && rawTokens.every((t) => fullHay.includes(t))) {
            score = 65;
          }
          return { item, score: Math.min(99, score) };
        }

        // Semantic scoring: direct token hits + conceptual cluster matches
        let s = 0;
        rawTokens.forEach((t) => {
          if (title.includes(t)) s += 40;
          if (subj.includes(t) || subcats.includes(t)) s += 30;
          if (tags.includes(t)) s += 26;
          if (summary.includes(t)) s += 22;
          if (content.includes(t)) s += 16;
        });
        semanticTokens.forEach((st) => {
          if (!rawTokens.includes(st) && fullHay.includes(st)) {
            s += 20;
          }
        });
        return { item, score: Math.min(99, s) };
      })
      .filter((r) => (q ? r.score > 0 : true));

    if (sortBy === 'recent') {
      return scored.sort((a, b) => new Date(b.item._date).getTime() - new Date(a.item._date).getTime());
    }
    return scored.sort((a, b) => b.score - a.score);
  }, [ecosystemItems, subjects, query, mode, subjectFilter, subcatFilter, typeFilter, sortBy, dateRange]);

  const getSubjectColor = (name: string) => {
    return subjects.find((s) => s.name === name)?.color || '#A78BFA';
  };

  return (
    <div className="space-y-4">
      {/* Search Bar & Dynamic Filters */}
      <div className="p-4 rounded-2xl bg-[#06060A]/85 backdrop-blur-xl border border-white/[0.08] space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && query.trim() && onAddSearchHistory(query.trim())}
            placeholder="Search notes, PDFs, articles, concepts, subjects, or ask a question..."
            className="flex-1 px-3.5 py-2.5 rounded-xl text-xs bg-black border border-white/[0.1] text-[#F4F4F5] focus:outline-none focus:border-white/[0.3]"
          />
          <div className="flex rounded-xl border border-white/[0.08] bg-black p-0.5 shrink-0">
            <button
              onClick={() => setMode('keyword')}
              className={`px-3 py-1.5 rounded-lg text-xs ${mode === 'keyword' ? 'bg-white/[0.14] text-white font-medium' : 'text-[#94A3B8]'}`}
            >
              Keyword
            </button>
            <button
              onClick={() => setMode('semantic')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${mode === 'semantic' ? 'bg-[#F4F4F5] text-[#050507]' : 'text-[#94A3B8]'}`}
            >
              Semantic
            </button>
          </div>
        </div>

        {/* Combinable Filter Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          <select
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value);
              setSubcatFilter('All');
            }}
            className="px-2.5 py-1.5 rounded-lg text-[11px] bg-black border border-white/[0.08] text-[#F4F4F5]"
          >
            <option value="All">All Subjects ({allSubjectNames.length})</option>
            {allSubjectNames.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>

          <select
            value={subcatFilter}
            onChange={(e) => setSubcatFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg text-[11px] bg-black border border-white/[0.08] text-[#F4F4F5]"
          >
            <option value="All">All Subcategories</option>
            {allSubcategories.map((sub) => (
              <option key={sub} value={sub}>{sub}</option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg text-[11px] bg-black border border-white/[0.08] text-[#F4F4F5]"
          >
            <option value="All">All Resource Types</option>
            <option value="Notes">Notes</option>
            <option value="PDFs">PDFs</option>
            <option value="Articles">Articles / URLs</option>
            <option value="Concepts">Concepts</option>
          </select>

          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as any)}
            className="px-2.5 py-1.5 rounded-lg text-[11px] bg-black border border-white/[0.08] text-[#F4F4F5]"
          >
            <option value="all">Any Date</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-2.5 py-1.5 rounded-lg text-[11px] bg-black border border-white/[0.08] text-[#F4F4F5]"
          >
            <option value="relevant">Most Relevant</option>
            <option value="recent">Recently Added</option>
          </select>
        </div>

        {/* Search History */}
        {searchHistory.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
            <span className="text-[#71717A]">Recent:</span>
            {searchHistory.slice(0, 5).map((h) => (
              <button
                key={h}
                onClick={() => setQuery(h)}
                className="px-2 py-0.5 rounded bg-black border border-white/[0.08] text-[#94A3B8] hover:text-white"
              >
                {h}
              </button>
            ))}
            <button onClick={onClearSearchHistory} className="text-[10px] text-[#71717A] hover:text-red-400 ml-1">
              Clear
            </button>
          </div>
        )}
      </div>

      {/* Connect Mode Banner */}
      {connectSource && (
        <div className="p-3 rounded-xl bg-[#09090D] border border-purple-400/40 flex items-center justify-between gap-3 text-xs">
          <span className="text-purple-200">
            Connecting from <strong>{connectSource.title}</strong> — click <strong>Connect Here</strong> on another result.
          </span>
          <button onClick={() => setConnectSource(null)} className="text-[#A1A1AA] hover:text-white">
            Cancel
          </button>
        </div>
      )}

      {/* Results Count */}
      <div className="flex items-center justify-between text-[11px] text-[#71717A] px-1">
        <span>{results.length} {results.length === 1 ? 'result' : 'results'} found</span>
        <span>Mode: {mode === 'semantic' ? 'Semantic (Conceptual)' : 'Exact Keyword'}</span>
      </div>

      {/* Results Grid */}
      {results.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#06060A]/85 border border-white/[0.08] text-center space-y-2">
          <p className="text-sm font-semibold text-[#F4F4F5]">No matching knowledge found</p>
          <p className="text-xs text-[#71717A]">
            Try switching to Semantic Search, clearing a filter, or adding new knowledge items.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {results.map(({ item, score }) => {
            const color = getSubjectColor(item.category);
            return (
              <div
                key={item.id}
                className="p-4 rounded-2xl bg-[#0B0B10]/90 backdrop-blur-xl border border-white/[0.08] hover:border-white/[0.2] space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md text-[10px] bg-white/[0.05] border border-white/[0.08] text-[#CBD5E1]">
                        {item.sourceType}
                      </span>
                      <span
                        className="px-2 py-0.5 rounded-md text-[10px] font-medium"
                        style={{
                          backgroundColor: `${color}1A`,
                          color,
                          border: `1px solid ${color}40`,
                        }}
                      >
                        {item.category || 'Uncategorized'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {query.trim() && (
                        <span className="text-[11px] font-semibold text-[#38BDF8]">{score}% match</span>
                      )}
                      <span className="text-[10px] text-[#71717A]">
                        {new Date(item._date).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <h3
                    onClick={() => (item._kind === 'knowledge' ? onOpenDoc(item) : onNavigateMesh?.())}
                    className="text-sm font-semibold text-[#F8FAFC] hover:underline cursor-pointer"
                  >
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#94A3B8] line-clamp-2">{item.summary}</p>

                  {item.tags && item.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {item.tags.slice(0, 4).map((tag: string) => (
                        <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded bg-black border border-white/[0.06] text-[#71717A]">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Result Actions */}
                <div className="pt-2.5 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => (item._kind === 'knowledge' ? onOpenDoc(item) : onNavigateMesh?.())}
                      className="px-2.5 py-1 rounded-lg bg-[#F4F4F5] text-[#050507] font-semibold hover:bg-white"
                    >
                      Open
                    </button>
                    {item._kind === 'knowledge' && (
                      <>
                        <button
                          onClick={() => setCollectionPickerId(collectionPickerId === item.id ? null : item.id)}
                          className="px-2 py-1 rounded-lg bg-black border border-white/[0.1] text-[#A1A1AA] hover:text-white"
                        >
                          + Collection
                        </button>
                        <select
                          value={item.category}
                          onChange={(e) => onMoveItemSubject(item.id, e.target.value)}
                          title="Change subject"
                          className="px-2 py-1 rounded-lg bg-black border border-white/[0.1] text-[10px] text-[#A1A1AA]"
                        >
                          {allSubjectNames.map((sName) => (
                            <option key={sName} value={sName}>{sName}</option>
                          ))}
                        </select>
                      </>
                    )}
                  </div>

                  {connectSource && connectSource.id !== item.id ? (
                    <button
                      onClick={() => {
                        onConnectItems(connectSource, item);
                        setConnectSource(null);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-purple-500/20 border border-purple-400/40 text-purple-200 font-medium"
                    >
                      Connect Here
                    </button>
                  ) : (
                    <button
                      onClick={() => setConnectSource(item)}
                      className="text-[#A1A1AA] hover:text-white"
                    >
                      Connect
                    </button>
                  )}
                </div>

                {collectionPickerId === item.id && (
                  <div className="p-2 rounded-xl bg-black border border-white/[0.1] flex flex-wrap gap-1.5">
                    {collections.length === 0 ? (
                      <span className="text-[10px] text-[#71717A]">No collections yet. Create one in Collections tab.</span>
                    ) : (
                      collections.map((col) => (
                        <button
                          key={col.id}
                          onClick={() => {
                            onAddToCollection(col.id, item.id);
                            setCollectionPickerId(null);
                          }}
                          className="px-2 py-1 rounded bg-white/[0.06] hover:bg-white/[0.14] text-[10px] text-[#E4E4E7]"
                        >
                          {col.name}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
