import React, { useState } from 'react';

export interface SubjectItem {
  id: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  subcategories: string[];
  createdAt: string;
}

const COLOR_OPTIONS = [
  '#A78BFA',
  '#38BDF8',
  '#34D399',
  '#F472B6',
  '#F59E0B',
  '#E4E4E7',
  '#FB7185',
  '#818CF8',
  '#2DD4BF',
];

const ICON_OPTIONS = ['🧠', '💻', '🌌', '📐', '💡', '📚', '🔐', '🚀', '🧬', '⚡', '🎯', '📝'];

interface SubjectManagerProps {
  subjects: SubjectItem[];
  knowledgeItems: any[];
  onAddSubject: (subject: Omit<SubjectItem, 'id' | 'createdAt'>) => void;
  onUpdateSubject: (id: string, patch: Partial<SubjectItem>) => void;
  onDeleteSubject: (id: string) => void;
  onMoveItemSubject: (itemId: string, newSubjectName: string) => void;
  onOpenCapture?: () => void;
}

export const SubjectManager: React.FC<SubjectManagerProps> = ({
  subjects,
  knowledgeItems,
  onAddSubject,
  onUpdateSubject,
  onDeleteSubject,
  onMoveItemSubject,
  onOpenCapture,
}) => {
  const [search, setSearch] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(COLOR_OPTIONS[0]);
  const [icon, setIcon] = useState(ICON_OPTIONS[0]);
  const [subInput, setSubInput] = useState('');
  const [subList, setSubList] = useState<string[]>([]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editColor, setEditColor] = useState(COLOR_OPTIONS[0]);
  const [editIcon, setEditIcon] = useState(ICON_OPTIONS[0]);
  const [newSubById, setNewSubById] = useState<Record<string, string>>({});

  const [confirmDelete, setConfirmDelete] = useState<SubjectItem | null>(null);
  const [movingSubject, setMovingSubject] = useState<string | null>(null);

  const filtered = subjects.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q) ||
      s.subcategories.some((sub) => sub.toLowerCase().includes(q))
    );
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddSubject({
      name: name.trim(),
      description: description.trim(),
      color,
      icon,
      subcategories: subList,
    });
    setName('');
    setDescription('');
    setSubList([]);
    setSubInput('');
    setShowAddForm(false);
  };

  const startEdit = (s: SubjectItem) => {
    setEditingId(s.id);
    setEditName(s.name);
    setEditDesc(s.description);
    setEditColor(s.color);
    setEditIcon(s.icon);
  };

  const saveEdit = (id: string) => {
    if (!editName.trim()) return;
    onUpdateSubject(id, {
      name: editName.trim(),
      description: editDesc.trim(),
      color: editColor,
      icon: editIcon,
    });
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header + Prominent + Add Subject Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#FAFAFA]">Dynamic Subjects</h1>
          <p className="text-xs text-[#A1A1AA]">
            Create unlimited subjects, subcategories, colors, and organize your knowledge items.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {onOpenCapture && (
            <button
              onClick={onOpenCapture}
              className="px-3.5 py-2 rounded-xl bg-[#09090C] hover:bg-[#141419] border border-white/[0.12] text-xs font-medium text-[#E4E4E7]"
            >
              + Add Knowledge
            </button>
          )}
          <button
            onClick={() => setShowAddForm((v) => !v)}
            className="px-4 py-2 rounded-xl bg-[#F4F4F5] hover:bg-white text-[#050507] text-xs font-semibold transition-colors shadow-[0_0_20px_rgba(255,255,255,0.12)]"
          >
            + Add Subject
          </button>
        </div>
      </div>

      {/* Create Subject Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreate}
          className="p-5 rounded-2xl bg-[#06060A]/90 border border-white/[0.12] space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#FAFAFA]">Create New Subject</h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-xs text-[#71717A] hover:text-white"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-[#A1A1AA] mb-1">Subject Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Quantum Computing, Startup Research..."
                className="w-full px-3 py-2 rounded-xl bg-black border border-white/[0.12] text-xs text-[#F4F4F5] focus:outline-none focus:border-white/[0.3]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#A1A1AA] mb-1">Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short description of this subject..."
                className="w-full px-3 py-2 rounded-xl bg-black border border-white/[0.12] text-xs text-[#F4F4F5] focus:outline-none focus:border-white/[0.3]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] text-[#A1A1AA] mb-1.5">Subject Color</label>
              <div className="flex flex-wrap gap-2">
                {COLOR_OPTIONS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`w-6 h-6 rounded-full border-2 transition-transform ${
                      color === c ? 'border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
            <div>
              <label className="block text-[11px] text-[#A1A1AA] mb-1.5">Subject Icon</label>
              <div className="flex flex-wrap gap-1.5">
                {ICON_OPTIONS.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setIcon(ic)}
                    className={`w-7 h-7 rounded-lg text-sm flex items-center justify-center border ${
                      icon === ic
                        ? 'bg-white/[0.15] border-white/[0.4]'
                        : 'bg-black border-white/[0.08]'
                    }`}
                  >
                    {ic}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-[#A1A1AA] mb-1">Subcategories (optional)</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={subInput}
                onChange={(e) => setSubInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (subInput.trim() && !subList.includes(subInput.trim())) {
                      setSubList((p) => [...p, subInput.trim()]);
                      setSubInput('');
                    }
                  }
                }}
                placeholder="Type subcategory and press Enter..."
                className="flex-1 px-3 py-2 rounded-xl bg-black border border-white/[0.12] text-xs text-[#F4F4F5]"
              />
              <button
                type="button"
                onClick={() => {
                  if (subInput.trim() && !subList.includes(subInput.trim())) {
                    setSubList((p) => [...p, subInput.trim()]);
                    setSubInput('');
                  }
                }}
                className="px-3 py-2 rounded-xl bg-white/[0.08] text-xs text-[#F4F4F5]"
              >
                Add
              </button>
            </div>
            {subList.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {subList.map((sub) => (
                  <span
                    key={sub}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/[0.08] text-[11px] text-[#E4E4E7]"
                  >
                    {sub}
                    <button
                      type="button"
                      onClick={() => setSubList((p) => p.filter((x) => x !== sub))}
                      className="text-[#71717A] hover:text-white"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-[#F4F4F5] hover:bg-white text-[#050507] text-xs font-semibold"
          >
            Save Subject
          </button>
        </form>
      )}

      {/* Search Subjects */}
      <div className="flex items-center gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search subjects or subcategories..."
          className="flex-1 px-3.5 py-2 rounded-xl bg-[#06060A] border border-white/[0.1] text-xs text-[#F4F4F5] focus:outline-none focus:border-white/[0.3]"
        />
        <span className="text-xs text-[#71717A] shrink-0">
          {filtered.length} {filtered.length === 1 ? 'subject' : 'subjects'}
        </span>
      </div>

      {/* Empty State */}
      {subjects.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#06060A]/85 border border-white/[0.08] text-center space-y-3">
          <p className="text-sm font-semibold text-[#F4F4F5]">No subjects created yet</p>
          <p className="text-xs text-[#A1A1AA] max-w-md mx-auto">
            Create your first custom subject (like Artificial Intelligence, Astronomy, Startup Research, or Creative Writing) to organize your knowledge.
          </p>
          <button
            onClick={() => setShowAddForm(true)}
            className="px-5 py-2 rounded-xl bg-[#F4F4F5] hover:bg-white text-[#050507] text-xs font-semibold"
          >
            + Add Your First Subject
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((s) => {
            const count = knowledgeItems.filter((i) => i.category === s.name).length;
            const isEditing = editingId === s.id;
            const subjectItems = knowledgeItems.filter((i) => i.category === s.name);

            return (
              <div
                key={s.id}
                className="p-5 rounded-2xl bg-[#06060A]/85 border border-white/[0.08] space-y-3"
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-black border border-white/[0.14] text-xs text-[#F4F4F5]"
                    />
                    <input
                      type="text"
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      placeholder="Description..."
                      className="w-full px-3 py-1.5 rounded-lg bg-black border border-white/[0.14] text-xs text-[#F4F4F5]"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {COLOR_OPTIONS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setEditColor(c)}
                          className={`w-5 h-5 rounded-full border-2 ${editColor === c ? 'border-white' : 'border-transparent'}`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {ICON_OPTIONS.map((ic) => (
                        <button
                          key={ic}
                          type="button"
                          onClick={() => setEditIcon(ic)}
                          className={`w-6 h-6 rounded text-xs border ${editIcon === ic ? 'bg-white/[0.15] border-white/[0.4]' : 'bg-black border-white/[0.08]'}`}
                        >
                          {ic}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => saveEdit(s.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#F4F4F5] text-[#050507] text-xs font-semibold"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1.5 rounded-lg bg-black border border-white/[0.1] text-xs text-[#A1A1AA]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0 border"
                          style={{
                            backgroundColor: `${s.color}18`,
                            borderColor: `${s.color}44`,
                          }}
                        >
                          {s.icon}
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-[#FAFAFA] truncate">{s.name}</h3>
                          <p className="text-[11px] text-[#71717A] truncate">
                            {s.description || 'No description'}
                          </p>
                        </div>
                      </div>
                      <span
                        className="text-[11px] font-semibold px-2 py-0.5 rounded-md shrink-0"
                        style={{
                          backgroundColor: `${s.color}1A`,
                          color: s.color,
                          border: `1px solid ${s.color}40`,
                        }}
                      >
                        {count} {count === 1 ? 'item' : 'items'}
                      </span>
                    </div>

                    {/* Subcategories */}
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap gap-1.5">
                        {s.subcategories.map((sub) => (
                          <span
                            key={sub}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.08] text-[10px] text-[#D4D4D8]"
                          >
                            {sub}
                            <button
                              onClick={() =>
                                onUpdateSubject(s.id, {
                                  subcategories: s.subcategories.filter((x) => x !== sub),
                                })
                              }
                              className="text-[#71717A] hover:text-white"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={newSubById[s.id] || ''}
                          onChange={(e) =>
                            setNewSubById((p) => ({ ...p, [s.id]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const val = (newSubById[s.id] || '').trim();
                              if (val && !s.subcategories.includes(val)) {
                                onUpdateSubject(s.id, {
                                  subcategories: [...s.subcategories, val],
                                });
                                setNewSubById((p) => ({ ...p, [s.id]: '' }));
                              }
                            }
                          }}
                          placeholder="+ Add subcategory..."
                          className="flex-1 px-2.5 py-1 rounded-lg bg-black border border-white/[0.08] text-[11px] text-[#F4F4F5]"
                        />
                      </div>
                    </div>

                    {/* Move items between subjects */}
                    {movingSubject === s.id && (
                      <div className="p-3 rounded-xl bg-black/80 border border-white/[0.08] space-y-2">
                        <p className="text-[10px] uppercase tracking-wider text-[#71717A]">
                          Move items from {s.name}
                        </p>
                        {subjectItems.length === 0 ? (
                          <p className="text-[11px] text-[#71717A]">No items in this subject.</p>
                        ) : (
                          subjectItems.map((it) => (
                            <div key={it.id} className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="truncate text-[#E4E4E7]">{it.title}</span>
                              <select
                                value={it.category}
                                onChange={(e) => onMoveItemSubject(it.id, e.target.value)}
                                className="px-2 py-1 rounded bg-[#09090C] border border-white/[0.12] text-[10px] text-[#F4F4F5]"
                              >
                                {subjects.map((opt) => (
                                  <option key={opt.id} value={opt.name}>
                                    {opt.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.06] text-[11px]">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => startEdit(s)}
                          className="text-[#A1A1AA] hover:text-white"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() =>
                            setMovingSubject(movingSubject === s.id ? null : s.id)
                          }
                          className="text-[#A1A1AA] hover:text-white"
                        >
                          {movingSubject === s.id ? 'Hide Items' : 'Move Items'}
                        </button>
                      </div>
                      <button
                        onClick={() => setConfirmDelete(s)}
                        className="text-red-400/80 hover:text-red-400"
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm p-6 rounded-2xl bg-[#07070A] border border-white/[0.12] space-y-4">
            <h3 className="text-sm font-semibold text-[#FAFAFA]">
              Delete &ldquo;{confirmDelete.name}&rdquo;?
            </h3>
            <p className="text-xs text-[#A1A1AA]">
              This removes the subject from your list. Existing knowledge items will remain intact and can be moved to another subject anytime.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmDelete(null)}
                className="px-3.5 py-1.5 rounded-lg bg-black border border-white/[0.12] text-xs text-[#A1A1AA]"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onDeleteSubject(confirmDelete.id);
                  setConfirmDelete(null);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-red-500/20 border border-red-500/40 text-xs text-red-300 font-semibold"
              >
                Delete Subject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
