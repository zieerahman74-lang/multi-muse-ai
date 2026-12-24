import { MuseAccount, SkillDefinition } from '../types';
import { DEFAULT_SKILLS } from '../data/defaultSkills';

const STORAGE_KEYS = {
  MUSE_ACCOUNTS: 'multi_muse_accounts_v1',
  SKILLS: 'multi_muse_skills_v1',
  GOOGLE_CLIENT_ID: 'multi_muse_google_client_id_v1',
} as const;

const DEFAULT_MUSE_ACCOUNTS: MuseAccount[] = [
  {
    id: 'muse-default-1',
    name: 'Muse Utama',
    role: 'General Productivity & Orchestrator',
    email: '',
    color: '#6366f1',
    apiKey: '',
    model: 'gemini-helium',
    systemPrompt:
      'Kamu adalah Muse Utama, asisten AI produktivitas serba bisa yang cerdas, terstruktur, dan proaktif dalam Bahasa Indonesia.',
    isActive: true,
    stats: { tasksCompleted: 0, tokensUsed: 0 },
    createdAt: Date.now(),
  },
];

function hasChromeStorage(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome.storage?.local);
}

async function readItem<T>(key: string): Promise<T | null> {
  if (hasChromeStorage()) {
    const res = await chrome.storage.local.get(key);
    return (res[key] as T) ?? null;
  }
  const raw = window.localStorage.getItem(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function writeItem<T>(key: string, value: T): Promise<void> {
  if (hasChromeStorage()) {
    await chrome.storage.local.set({ [key]: value });
    return;
  }
  window.localStorage.setItem(key, JSON.stringify(value));
}

export async function loadMuseAccounts(): Promise<MuseAccount[]> {
  const saved = await readItem<MuseAccount[]>(STORAGE_KEYS.MUSE_ACCOUNTS);
  if (saved && Array.isArray(saved) && saved.length > 0) {
    return saved;
  }
  await writeItem(STORAGE_KEYS.MUSE_ACCOUNTS, DEFAULT_MUSE_ACCOUNTS);
  return DEFAULT_MUSE_ACCOUNTS;
}

export async function saveMuseAccounts(accounts: MuseAccount[]): Promise<void> {
  await writeItem(STORAGE_KEYS.MUSE_ACCOUNTS, accounts);
}

export async function loadSkills(): Promise<SkillDefinition[]> {
  const saved = await readItem<SkillDefinition[]>(STORAGE_KEYS.SKILLS);
  if (saved && Array.isArray(saved) && saved.length > 0) {
    const savedMap = new Map(saved.map((s) => [s.id, s]));
    const mergedBuiltIns = DEFAULT_SKILLS.map((def) => {
      const existing = savedMap.get(def.id);
      return existing ? { ...def, enabled: existing.enabled } : def;
    });
    const customSkills = saved.filter((s) => !s.isBuiltIn);
    const merged = [...mergedBuiltIns, ...customSkills];
    if (merged.length !== saved.length) {
      await writeItem(STORAGE_KEYS.SKILLS, merged);
    }
    return merged;
  }
  await writeItem(STORAGE_KEYS.SKILLS, DEFAULT_SKILLS);
  return DEFAULT_SKILLS;
}

export async function saveSkills(skills: SkillDefinition[]): Promise<void> {
  await writeItem(STORAGE_KEYS.SKILLS, skills);
}

export async function loadGoogleClientId(): Promise<string> {
  const saved = await readItem<string>(STORAGE_KEYS.GOOGLE_CLIENT_ID);
  return saved ?? '';
}

export async function saveGoogleClientId(clientId: string): Promise<void> {
  await writeItem(STORAGE_KEYS.GOOGLE_CLIENT_ID, clientId.trim());
}
