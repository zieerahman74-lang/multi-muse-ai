import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  Key,
  LayoutGrid,
  Link2,
  MessageSquare,
  Radio,
  Sparkles,
  Users,
  Wand2,
  Wrench,
} from 'lucide-react';
import {
  ChromePageContext,
  MuseAccount,
  MuseAgentInstance,
  PendingConfirmation,
  SkillDefinition,
  WorkspaceAuthState,
} from './types';
import {
  loadGoogleClientId,
  loadMuseAccounts,
  loadSkills,
  saveGoogleClientId,
  saveMuseAccounts,
  saveSkills,
} from './services/storageService';
import { getActivePageContext, isElectronContext } from './services/chromeBridge';
import {
  authorizeGoogleWorkspace,
  clearWorkspaceToken,
  WORKSPACE_SCOPES,
} from './services/googleWorkspace';
import {
  planSubtasksWithOrchestrator,
  runMuseAgent,
  synthesizeCommanderResults,
} from './services/geminiAgentRunner';
import { OrchestratorTab } from './components/OrchestratorTab';
import { MuseAccountsTab } from './components/MuseAccountsTab';
import { SkillsTab } from './components/SkillsTab';
import { ConnectionsTab } from './components/ConnectionsTab';
import { ConfirmActionModal } from './components/ConfirmActionModal';
import { ElectronBrowserPane } from './components/ElectronBrowserPane';
import { CreativeStudioTab } from './components/CreativeStudioTab';
import { AccountsDashboard } from './components/AccountsDashboard';
import { ChatMessage, MuseChatTab } from './components/MuseChatTab';

type TabId =
  | 'accounts'
  | 'chat'
  | 'grid'
  | 'orchestrator'
  | 'studio'
  | 'muses'
  | 'skills'
  | 'connections';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('accounts');
  const [museAccounts, setMuseAccounts] = useState<MuseAccount[]>([]);
  const [selectedMuseId, setSelectedMuseId] = useState<string>('');
  const [skills, setSkills] = useState<SkillDefinition[]>([]);
  const [agents, setAgents] = useState<MuseAgentInstance[]>([]);
  const [activePage, setActivePage] = useState<ChromePageContext | null>(null);
  const [confirmQueue, setConfirmQueue] = useState<PendingConfirmation[]>([]);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [commanderSynthesis, setCommanderSynthesis] = useState<string | null>(null);
  const [isSynthesizing, setIsSynthesizing] = useState<boolean>(false);
  const [chatsByAccount, setChatsByAccount] = useState<Record<string, ChatMessage[]>>({});
  const [workspaceAuth, setWorkspaceAuth] = useState<WorkspaceAuthState>({
    clientId: '',
    isConnected: false,
    scopes: WORKSPACE_SCOPES,
  });

  const refreshPageContext = useCallback(async () => {
    try {
      const ctx = await getActivePageContext();
      setActivePage(ctx);
    } catch {
      // ignore in restricted pages
    }
  }, []);

  useEffect(() => {
    (async () => {
      const [loadedAccounts, loadedSkills, loadedClientId] = await Promise.all([
        loadMuseAccounts(),
        loadSkills(),
        loadGoogleClientId(),
      ]);
      setMuseAccounts(loadedAccounts);
      setSelectedMuseId(loadedAccounts[0]?.id || '');
      setSkills(loadedSkills);
      setWorkspaceAuth((prev) => ({ ...prev, clientId: loadedClientId }));
      await refreshPageContext();
    })();
  }, [refreshPageContext]);

  const requestConfirmation = useCallback(
    (req: Omit<PendingConfirmation, 'id' | 'resolve'>): Promise<boolean> => {
      return new Promise((resolve) => {
        const item: PendingConfirmation = {
          ...req,
          id: `confirm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          resolve: (approved: boolean) => {
            setConfirmQueue((prev) => prev.filter((q) => q.id !== item.id));
            resolve(approved);
          },
        };
        setConfirmQueue((prev) => [...prev, item]);
      });
    },
    []
  );

  const handleLaunchSwarm = async (params: {
    goal: string;
    mode: 'single_muse' | 'multi_muse';
    agentCount: number;
    skillId: string | 'auto';
    includePageContext: boolean;
    autoPilot: boolean;
  }) => {
    const activeMuses = museAccounts.filter((m) => m.isActive);
    const primaryMuse =
      museAccounts.find((m) => m.id === selectedMuseId) || activeMuses[0] || museAccounts[0];

    if (!primaryMuse) return;

    let pageContextText: string | undefined;
    if (params.includePageContext) {
      try {
        const ctx = await getActivePageContext();
        setActivePage(ctx);
        pageContextText = `Judul: ${ctx.title}\nURL: ${ctx.url}\nTeks Terpilih: ${
          ctx.selectedText || '-'
        }\nKonten Halaman:\n${ctx.textContent.slice(0, 6000)}`;
      } catch {
        pageContextText = undefined;
      }
    }

    const enabledSkills = skills.filter((s) => s.enabled);
    const fallbackSkill = enabledSkills[0] || skills[0];

    let plannedTasks: Array<{ agentRole: string; skillId: string; task: string }>;

    if (params.skillId === 'auto' && params.agentCount > 1) {
      try {
        plannedTasks = await planSubtasksWithOrchestrator({
          muse: primaryMuse,
          goal: params.goal,
          agentCount: params.agentCount,
          availableSkills: enabledSkills,
        });
      } catch {
        plannedTasks = Array.from({ length: params.agentCount }, (_, i) => ({
          agentRole: `Agent #${i + 1}`,
          skillId: enabledSkills[i % enabledSkills.length]?.id || fallbackSkill.id,
          task: `${params.goal} (Bagian ${i + 1}/${params.agentCount})`,
        }));
      }
    } else {
      const chosenSkillId =
        params.skillId === 'auto' ? fallbackSkill.id : params.skillId;
      plannedTasks = Array.from({ length: params.agentCount }, (_, i) => ({
        agentRole:
          params.agentCount === 1
            ? `${primaryMuse.name} Agent`
            : `Agent #${i + 1}`,
        skillId: chosenSkillId,
        task:
          params.agentCount === 1
            ? params.goal
            : `${params.goal} — Fokus sudut pandang/bagian #${i + 1}`,
      }));
    }

    const musePool =
      params.mode === 'multi_muse' && activeMuses.length > 0
        ? activeMuses
        : [primaryMuse];

    const newAgents: MuseAgentInstance[] = plannedTasks.map((pt, idx) => {
      const assignedMuse = musePool[idx % musePool.length];
      return {
        id: `agent-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        name: pt.agentRole,
        museAccountId: assignedMuse.id,
        skillId: pt.skillId,
        task: pt.task,
        status: 'running',
        output: '',
        logs: [],
        startedAt: Date.now(),
      };
    });

    setAgents((prev) => [...newAgents, ...prev]);
    setCommanderSynthesis(null);

    const completedResults: Array<{ agentName: string; task: string; output: string }> = [];

    await Promise.all(
      newAgents.map(async (ag) => {
        let muse = museAccounts.find((m) => m.id === ag.museAccountId) || primaryMuse;
        const skill = skills.find((s) => s.id === ag.skillId) || fallbackSkill;

        const runWithAccount = async (targetMuse: MuseAccount) =>
          runMuseAgent({
            agentId: ag.id,
            agentName: ag.name,
            muse: targetMuse,
            skill,
            task: ag.task,
            attachedContext: pageContextText,
            autoPilot: params.autoPilot,
            callbacks: {
              onLog: (log) => {
                setAgents((prev) =>
                  prev.map((item) =>
                    item.id === ag.id
                      ? { ...item, logs: [...item.logs, log] }
                      : item
                  )
                );
              },
              onStatusChange: (status) => {
                setAgents((prev) =>
                  prev.map((item) =>
                    item.id === ag.id ? { ...item, status } : item
                  )
                );
              },
              onTokensUsed: (tokens) => {
                setMuseAccounts((prev) => {
                  const updated = prev.map((m) =>
                    m.id === targetMuse.id
                      ? {
                          ...m,
                          stats: {
                            tasksCompleted: m.stats.tasksCompleted,
                            tokensUsed: m.stats.tokensUsed + tokens,
                          },
                        }
                      : m
                  );
                  saveMuseAccounts(updated);
                  return updated;
                });
              },
              onRequestConfirm: requestConfirmation,
            },
          });

        try {
          let output: string;
          try {
            output = await runWithAccount(muse);
          } catch (firstErr) {
            const msg = firstErr instanceof Error ? firstErr.message : String(firstErr);
            const isQuotaError = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
            const backupMuse = isQuotaError
              ? activeMuses.find((m) => m.id !== muse.id && m.apiKey.trim())
              : undefined;
            if (backupMuse) {
              muse = backupMuse;
              output = await runWithAccount(backupMuse);
            } else {
              throw firstErr;
            }
          }

          completedResults.push({
            agentName: ag.name,
            task: ag.task,
            output,
          });

          setAgents((prev) =>
            prev.map((item) =>
              item.id === ag.id
                ? {
                    ...item,
                    status: 'completed',
                    output,
                    completedAt: Date.now(),
                  }
                : item
            )
          );

          setMuseAccounts((prev) => {
            const updated = prev.map((m) =>
              m.id === muse.id
                ? {
                    ...m,
                    stats: {
                      ...m.stats,
                      tasksCompleted: m.stats.tasksCompleted + 1,
                    },
                  }
                : m
            );
            saveMuseAccounts(updated);
            return updated;
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          setAgents((prev) =>
            prev.map((item) =>
              item.id === ag.id
                ? {
                    ...item,
                    status: 'error',
                    error: msg,
                    completedAt: Date.now(),
                  }
                : item
            )
          );
        }
      })
    );

    if (newAgents.length > 1 && completedResults.length > 0) {
      setIsSynthesizing(true);
      try {
        const synthesis = await synthesizeCommanderResults({
          muse: primaryMuse,
          goal: params.goal,
          agentResults: completedResults,
        });
        setCommanderSynthesis(synthesis);
      } catch {
        // fallback
      } finally {
        setIsSynthesizing(false);
      }
    }
  };

  const handleSaveMuseAccount = (account: MuseAccount) => {
    setMuseAccounts((prev) => {
      const exists = prev.some((m) => m.id === account.id);
      const updated = exists
        ? prev.map((m) => (m.id === account.id ? account : m))
        : [...prev, account];
      saveMuseAccounts(updated);
      return updated;
    });
  };

  const handleDeleteMuseAccount = (id: string) => {
    setMuseAccounts((prev) => {
      const updated = prev.filter((m) => m.id !== id);
      saveMuseAccounts(updated);
      if (selectedMuseId === id && updated[0]) {
        setSelectedMuseId(updated[0].id);
      }
      return updated;
    });
  };

  const handleToggleMuseActive = (id: string) => {
    setMuseAccounts((prev) => {
      const updated = prev.map((m) =>
        m.id === id ? { ...m, isActive: !m.isActive } : m
      );
      saveMuseAccounts(updated);
      return updated;
    });
  };

  const handleToggleSkill = (id: string) => {
    setSkills((prev) => {
      const updated = prev.map((s) =>
        s.id === id ? { ...s, enabled: !s.enabled } : s
      );
      saveSkills(updated);
      return updated;
    });
  };

  const handleSaveSkill = (skill: SkillDefinition) => {
    setSkills((prev) => {
      const updated = [...prev, skill];
      saveSkills(updated);
      return updated;
    });
  };

  const handleDeleteSkill = (id: string) => {
    setSkills((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      saveSkills(updated);
      return updated;
    });
  };

  const handleUpdateClientId = (clientId: string) => {
    setWorkspaceAuth((prev) => ({ ...prev, clientId }));
    saveGoogleClientId(clientId);
  };

  const handleConnectWorkspace = async () => {
    setWorkspaceError(null);
    try {
      const res = await authorizeGoogleWorkspace(workspaceAuth.clientId);
      setWorkspaceAuth((prev) => ({
        ...prev,
        isConnected: true,
        expiresAt: res.expiresAt,
        userEmail: res.email,
      }));
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDisconnectWorkspace = () => {
    clearWorkspaceToken();
    setWorkspaceAuth((prev) => ({
      ...prev,
      isConnected: false,
      userEmail: undefined,
      expiresAt: undefined,
    }));
  };

  const runningCount = agents.filter(
    (a) => a.status === 'running' || a.status === 'waiting_confirm'
  ).length;
  const activeAccount =
    museAccounts.find((m) => m.id === selectedMuseId) || museAccounts[0];
  const inElectron = isElectronContext();

  const renderMainView = () => {
    switch (activeTab) {
      case 'accounts':
      case 'grid':
        return (
          <AccountsDashboard
            accounts={museAccounts}
            selectedMuseId={selectedMuseId}
            totalSkillsCount={skills.filter((s) => s.enabled).length}
            runningAgentsCount={runningCount}
            onSelectMuse={setSelectedMuseId}
            onOpenBroadcast={() => setActiveTab('orchestrator')}
            onOpenMuseTalk={() => setActiveTab('chat')}
            onOpenAddAccount={() => setActiveTab('muses')}
            onOpenStudio={() => setActiveTab('studio')}
            onOpenSkills={() => setActiveTab('skills')}
            onQuickCommandAll={(goal) => {
              const activeCount = museAccounts.filter((m) => m.isActive).length;
              setActiveTab('orchestrator');
              void handleLaunchSwarm({
                goal,
                mode: 'multi_muse',
                agentCount: Math.max(activeCount, 2),
                skillId: 'auto',
                includePageContext: true,
                autoPilot: true,
              });
            }}
            isGridView={activeTab === 'grid'}
          />
        );
      case 'chat':
        return (
          <MuseChatTab
            accounts={museAccounts}
            selectedMuseId={selectedMuseId}
            onSelectMuseId={setSelectedMuseId}
            chatsByAccount={chatsByAccount}
            onAddMessage={(accountId, msg) =>
              setChatsByAccount((prev) => ({
                ...prev,
                [accountId]: [...(prev[accountId] || []), msg],
              }))
            }
            onClearChat={(accountId) =>
              setChatsByAccount((prev) => ({ ...prev, [accountId]: [] }))
            }
            onOpenApiKeys={() => setActiveTab('muses')}
          />
        );
      case 'orchestrator':
        return (
          <OrchestratorTab
            museAccounts={museAccounts}
            selectedMuseId={selectedMuseId}
            onSelectMuseId={setSelectedMuseId}
            skills={skills}
            agents={agents}
            activePage={activePage}
            onRefreshPageContext={refreshPageContext}
            onLaunchSwarm={handleLaunchSwarm}
            commanderSynthesis={commanderSynthesis}
            isSynthesizing={isSynthesizing}
            onClearCompleted={() => {
              setCommanderSynthesis(null);
              setAgents((prev) =>
                prev.filter((a) => a.status === 'running' || a.status === 'waiting_confirm')
              );
            }}
          />
        );
      case 'studio':
        return (
          <CreativeStudioTab
            museAccounts={museAccounts}
            selectedMuseId={selectedMuseId}
            onSelectMuseId={setSelectedMuseId}
          />
        );
      case 'muses':
        return (
          <MuseAccountsTab
            accounts={museAccounts}
            onSaveAccount={handleSaveMuseAccount}
            onDeleteAccount={handleDeleteMuseAccount}
            onToggleActive={handleToggleMuseActive}
            onQuickUseMuse={(id) => {
              setSelectedMuseId(id);
              setActiveTab('orchestrator');
            }}
          />
        );
      case 'skills':
        return (
          <SkillsTab
            skills={skills}
            onToggleSkill={handleToggleSkill}
            onSaveSkill={handleSaveSkill}
            onDeleteSkill={handleDeleteSkill}
            onUseSkillInOrchestrator={() => setActiveTab('orchestrator')}
          />
        );
      case 'connections':
        return (
          <ConnectionsTab
            activePage={activePage}
            onRefreshPageContext={refreshPageContext}
            workspaceAuth={workspaceAuth}
            onUpdateClientId={handleUpdateClientId}
            onConnectWorkspace={handleConnectWorkspace}
            onDisconnectWorkspace={handleDisconnectWorkspace}
            workspaceError={workspaceError}
          />
        );
    }
  };

  // Compact layout for Chrome Side Panel & Electron Right Panel
  const compactPanel = (
    <div
      className={
        inElectron
          ? 'w-[420px] shrink-0 h-screen bg-[#0c0a1a] text-slate-100 flex flex-col border-l border-white/10'
          : 'min-h-screen bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-purple-950/40 via-[#0c0a1a] to-[#070612] text-slate-100 flex flex-col md:flex-row'
      }
    >
      {/* PC Left Sidebar (visible on medium+ screens when not in narrow Electron sidebar) */}
      {!inElectron && (
        <aside className="hidden md:flex md:w-60 md:shrink-0 md:flex-col md:justify-between border-r border-white/10 bg-[#120e24]/90 backdrop-blur-xl p-4">
          <div className="space-y-6">
            <div className="flex items-center gap-2.5 px-1">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-purple-500/30">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <div>
                <div className="text-sm font-bold tracking-wide text-white">MULTI-MUSE</div>
                <div className="text-[10px] text-purple-300/80">PC & Web v1.1.0</div>
              </div>
            </div>

            <div className="space-y-1">
              {(
                [
                  { id: 'accounts', label: 'Akun', icon: Users },
                  { id: 'chat', label: 'Chat Akun', icon: MessageSquare },
                  { id: 'studio', label: 'Studio Kreatif', icon: Wand2 },
                  { id: 'skills', label: '100 Skill', icon: Wrench },
                  { id: 'connections', label: 'Koneksi', icon: Link2 },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md shadow-purple-500/20'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1 border-t border-white/10 pt-4">
              <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Fitur Pro
              </div>
              {(
                [
                  { id: 'orchestrator', label: 'Muse Talk & Agent', icon: MessageSquare },
                  { id: 'grid', label: 'Grid Akun', icon: LayoutGrid },
                  { id: 'orchestrator', label: 'Broadcast', icon: Radio, isBroadcast: true },
                  { id: 'muses', label: 'Bank API Key', icon: Key },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active =
                  !('isBroadcast' in item) && activeTab === item.id;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition cursor-pointer ${
                      active
                        ? 'bg-white/10 text-white'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 text-purple-300" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom Active Account Card (matching PC screenshot) */}
          {activeAccount && (
            <div
              onClick={() => setActiveTab('muses')}
              className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 cursor-pointer hover:border-purple-500/40 transition"
            >
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                  style={{ backgroundColor: activeAccount.color }}
                >
                  {activeAccount.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] text-slate-400">Akun aktif</div>
                  <div className="text-xs font-semibold text-white truncate">
                    {activeAccount.name}
                  </div>
                </div>
              </div>
              <div className="mt-1.5 text-[10px] truncate">
                {activeAccount.apiKey ? (
                  <span className="text-emerald-400">● API Key siap digunakan</span>
                ) : (
                  <span className="text-amber-400">● Klik untuk isi API Key</span>
                )}
              </div>
            </div>
          )}
        </aside>
      )}

      {/* Mobile / Side Panel Top Header */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-4">
        <header
          className={`${
            inElectron ? 'flex' : 'flex md:hidden'
          } sticky top-0 z-30 items-center justify-between border-b border-white/10 bg-[#0e0b1d]/90 backdrop-blur-xl px-4 py-3`}
        >
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-extrabold tracking-wide text-white">
                MULTI-MUSE
              </span>
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-[9px] font-bold text-purple-200">
                PRO
              </span>
            </div>
            <p className="text-[9px] tracking-widest text-slate-400 uppercase mt-0.5">
              Semua Akunmu, Satu Tempat
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {runningCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/20 border border-indigo-500/40 px-2 py-0.5 text-[10px] font-medium text-indigo-300">
                <Activity className="h-3 w-3 animate-pulse" />
                {runningCount}
              </span>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('connections')}
              className={`rounded-full px-2.5 py-1 text-[10px] font-medium cursor-pointer ${
                workspaceAuth.isConnected
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-white/10 text-slate-300'
              }`}
            >
              {workspaceAuth.isConnected ? 'Gmail ✓' : 'Koneksi'}
            </button>
          </div>
        </header>

        {/* Main Workspace Body */}
        <main className="flex-1 p-4 md:p-6 overflow-y-auto max-w-5xl w-full mx-auto">
          {renderMainView()}
        </main>

        {/* Mobile / Side Panel Floating Bottom Pill Navigation (matching HP screenshot) */}
        <nav
          className={`${
            inElectron ? 'flex' : 'flex md:hidden'
          } fixed bottom-3 left-3 right-3 z-40 mx-auto max-w-md items-center justify-around rounded-full border border-white/15 bg-[#17132c]/95 backdrop-blur-xl px-2 py-1.5 shadow-2xl`}
        >
          {(
            [
              { id: 'accounts', label: 'Akun', icon: Users },
              { id: 'chat', label: 'Chat', icon: MessageSquare },
              { id: 'orchestrator', label: 'Broadcast', icon: Bot },
              { id: 'studio', label: 'Studio', icon: Wand2 },
              { id: 'muses', label: 'API Key', icon: Key },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-full px-3 py-1.5 text-[10px] font-medium transition cursor-pointer ${
                  active
                    ? 'bg-white text-slate-950 font-semibold shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <ConfirmActionModal confirmation={confirmQueue[0] ?? null} />
    </div>
  );

  if (inElectron) {
    return (
      <div className="flex h-screen w-screen overflow-hidden bg-[#0c0a1a]">
        <ElectronBrowserPane
          museAccounts={museAccounts}
          selectedMuseId={selectedMuseId}
          onSelectMuseId={setSelectedMuseId}
          onPageNavigated={refreshPageContext}
        />
        {compactPanel}
      </div>
    );
  }

  return compactPanel;
};

export default App;
