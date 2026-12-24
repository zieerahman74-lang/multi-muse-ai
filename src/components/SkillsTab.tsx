import React, { useState } from 'react';
import {
  Calendar,
  Code2,
  Globe,
  Mail,
  PenTool,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { AgentToolName, SkillDefinition } from '../types';

interface SkillsTabProps {
  skills: SkillDefinition[];
  onToggleSkill: (id: string) => void;
  onSaveSkill: (skill: SkillDefinition) => void;
  onDeleteSkill: (id: string) => void;
  onUseSkillInOrchestrator: (skillId: string) => void;
}

const TOOL_LABELS: Record<AgentToolName, string> = {
  chrome_get_page_context: 'Baca Tab Aktif',
  chrome_inspect_interactive: 'Petakan Elemen Web',
  chrome_list_tabs: 'Daftar Tab Chrome',
  chrome_open_tab: 'Buka Tab Baru',
  chrome_navigate: 'Navigasi URL',
  chrome_click_element: 'Klik Elemen Web',
  chrome_fill_input: 'Isi Form Web',
  chrome_select_option: 'Pilih Dropdown',
  chrome_scroll: 'Scroll Halaman',
  chrome_press_key: 'Tekan Keyboard',
  chrome_scrape_elements: 'Scrape DOM',
  gmail_list_messages: 'Baca Inbox Gmail',
  gmail_read_message: 'Baca Isi Email',
  gmail_send_email: 'Kirim Email',
  calendar_list_events: 'Lihat Kalender',
  calendar_create_event: 'Buat Acara Kalender',
  drive_search_files: 'Cari File Drive',
  docs_create_document: 'Buat Google Docs',
};

function SkillIcon({ icon }: { icon: string }) {
  switch (icon) {
    case 'Search':
      return <Search className="h-4 w-4 text-sky-400" />;
    case 'Mail':
      return <Mail className="h-4 w-4 text-rose-400" />;
    case 'Globe':
      return <Globe className="h-4 w-4 text-emerald-400" />;
    case 'Calendar':
      return <Calendar className="h-4 w-4 text-amber-400" />;
    case 'PenTool':
      return <PenTool className="h-4 w-4 text-purple-400" />;
    case 'Code2':
      return <Code2 className="h-4 w-4 text-indigo-400" />;
    default:
      return <Wrench className="h-4 w-4 text-indigo-400" />;
  }
}

export const SkillsTab: React.FC<SkillsTabProps> = ({
  skills,
  onToggleSkill,
  onSaveSkill,
  onDeleteSkill,
  onUseSkillInOrchestrator,
}) => {
  const [creating, setCreating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [promptTemplate, setPromptTemplate] = useState('');
  const [selectedTools, setSelectedTools] = useState<AgentToolName[]>([
    'chrome_get_page_context',
  ]);

  const categories = [
    { id: 'all', label: 'Semua' },
    { id: 'research', label: 'Riset' },
    { id: 'email', label: 'Email' },
    { id: 'chrome', label: 'Kontrol Web' },
    { id: 'workspace', label: 'Workspace' },
    { id: 'content', label: 'Konten' },
    { id: 'coding', label: 'Coding' },
    { id: 'custom', label: 'Kustom' },
  ];

  const filteredSkills = skills.filter((s) => {
    const matchCat = activeCategory === 'all' || s.category === activeCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchQuery =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  const toggleTool = (t: AgentToolName) => {
    setSelectedTools((prev) =>
      prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]
    );
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !promptTemplate.trim()) return;
    onSaveSkill({
      id: `skill-custom-${Date.now()}`,
      name: name.trim(),
      description: description.trim() || 'Skill kustom buatan pengguna.',
      category: 'custom',
      icon: 'Wrench',
      promptTemplate: promptTemplate.trim(),
      tools: selectedTools,
      enabled: true,
      isBuiltIn: false,
    });
    setName('');
    setDescription('');
    setPromptTemplate('');
    setCreating(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-indigo-400" />
            Skill Library ({skills.filter((s) => s.enabled).length}/{skills.length} Aktif)
          </h2>
          <p className="text-[11px] text-slate-400">
            100 skill siap pakai + buat skill kustom sendiri.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="inline-flex items-center gap-1 rounded-xl bg-indigo-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-400 transition cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Buat Skill
        </button>
      </div>

      {/* Search & Category Filter */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Cari dari ${skills.length} skill (misal: TikTok, SEO, Gmail, SQL)...`}
            className="w-full rounded-xl border border-slate-800 bg-slate-900/90 pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`rounded-lg px-2 py-1 text-[10px] font-medium transition cursor-pointer ${
                activeCategory === cat.id
                  ? 'bg-indigo-500 text-white'
                  : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {creating && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-indigo-500/40 bg-slate-900 p-3.5 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-indigo-300">Skill Kustom Baru</span>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama Skill (misal: Analisis Marketplace)"
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Deskripsi singkat..."
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
          />
          <textarea
            rows={3}
            required
            value={promptTemplate}
            onChange={(e) => setPromptTemplate(e.target.value)}
            placeholder="Instruksi sistem untuk agent saat memakai skill ini..."
            className="w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none resize-none"
          />
          <div>
            <span className="block text-[11px] text-slate-400 mb-1.5">Tool yang Diizinkan:</span>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(TOOL_LABELS) as AgentToolName[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => toggleTool(t)}
                  className={`rounded-lg border px-2 py-1 text-[10px] transition cursor-pointer ${
                    selectedTools.includes(t)
                      ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                      : 'border-slate-800 bg-slate-950 text-slate-400'
                  }`}
                >
                  {TOOL_LABELS[t]}
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="submit"
              className="rounded-lg bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-400 cursor-pointer"
            >
              Simpan Skill
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2.5">
        <div className="text-[11px] text-slate-500 px-0.5">
          Menampilkan {filteredSkills.length} dari {skills.length} skill
        </div>
        {filteredSkills.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-800 p-5 text-center text-xs text-slate-400">
            Tidak ada skill yang cocok dengan pencarian "{searchQuery}".
          </div>
        )}
        {filteredSkills.map((skill) => (
          <div
            key={skill.id}
            className={`rounded-2xl border p-3 transition ${
              skill.enabled
                ? 'border-slate-800 bg-slate-900/80'
                : 'border-slate-800/50 bg-slate-900/30 opacity-60'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-800/90">
                  <SkillIcon icon={skill.icon} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-100">{skill.name}</span>
                    {!skill.isBuiltIn && (
                      <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[9px] text-purple-300">
                        Kustom
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400 leading-snug">
                    {skill.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <input
                  type="checkbox"
                  checked={skill.enabled}
                  onChange={() => onToggleSkill(skill.id)}
                  className="h-4 w-4 accent-indigo-500 cursor-pointer"
                  title="Aktifkan/Nonaktifkan Skill"
                />
                {!skill.isBuiltIn && (
                  <button
                    type="button"
                    onClick={() => onDeleteSkill(skill.id)}
                    className="rounded-lg p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-800/70 pt-2">
              <div className="flex flex-wrap gap-1">
                {skill.tools.slice(0, 3).map((t) => (
                  <span
                    key={t}
                    className="rounded-md bg-slate-950 px-1.5 py-0.5 text-[10px] text-slate-400 border border-slate-800"
                  >
                    {TOOL_LABELS[t] || t}
                  </span>
                ))}
                {skill.tools.length > 3 && (
                  <span className="text-[10px] text-slate-500 px-1">
                    +{skill.tools.length - 3}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => onUseSkillInOrchestrator(skill.id)}
                className="shrink-0 text-[11px] font-medium text-indigo-400 hover:text-indigo-300 cursor-pointer"
              >
                Pakai Skill →
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
