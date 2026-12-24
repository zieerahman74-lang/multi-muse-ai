import React, { useCallback, useEffect, useState } from 'react';
import { Bot, Link2, Sparkles, Users, Wand2, Wrench } from 'lucide-react';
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

type TabId = 'orchestrator' | 'studio' | 'muses' | 'skills' | 'connections';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('orchestrator');
  const [museAccounts, setMuseAccounts] = useState<MuseAccount[]>([]);
  const [selectedMuseId, setSelectedMuseId] = useState<string>('');
  const [skills, setSkills] = useState<SkillDefinition[]>([]);
  const [agents, setAgents] = useState<MuseAgentInstance[]>([]);
  const [activePage, setActivePage] = useState<ChromePageContext | null>(null);
  const [confirmQueue, setConfirmQueue] = useState<PendingConfirmation[]>([]);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [commanderSynthesis, setCommanderSynthesis] = useState<string | null>(null);
  const [isSynthesizing, setIsSynthesizing] = useState<boolean>(false);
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
        // fallback if synthesis fails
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

  const inElectron = isElectronContext();

  const sidePanelContent = (
    <div
      className={
        inElectron
          ? 'w-[420px] shrink-0 h-screen bg-slate-950 text-slate-100 flex flex-col border-l border-slate-800'
          : 'min-h-screen bg-slate-950 text-slate-100 flex flex-col max-w-2xl mx-auto'
      }
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md px-3.5 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-md shadow-indigo-500/25">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white leading-none">
                Multi-Muse AI
              </h1>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Multi-Akun Agent & Chrome Workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {runningCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/20 border border-indigo-500/40 px-2 py-0.5 text-[10px] font-medium text-indigo-300">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-pulse" />
                {runningCount} Aktif
              </span>
            )}
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                workspaceAuth.isConnected
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {workspaceAuth.isConnected ? 'Gmail ✓' : 'Workspace Off'}
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="mt-2.5 grid grid-cols-5 gap-1 rounded-xl bg-slate-900/90 p-1 border border-slate-800/80">
          {(
            [
              { id: 'orchestrator', label: 'Agent', icon: Bot },
              { id: 'studio', label: 'Studio', icon: Wand2 },
              { id: 'muses', label: 'Muse', icon: Users },
              { id: 'skills', label: 'Skill', icon: Wrench },
              { id: 'connections', label: 'Koneksi', icon: Link2 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-medium transition cursor-pointer ${
                  active
                    ? 'bg-indigo-500 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-3.5 overflow-y-auto">
        {activeTab === 'orchestrator' && (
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
        )}

        {activeTab === 'studio' && (
          <CreativeStudioTab
            museAccounts={museAccounts}
            selectedMuseId={selectedMuseId}
            onSelectMuseId={setSelectedMuseId}
          />
        )}

        {activeTab === 'muses' && (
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
        )}

        {activeTab === 'skills' && (
          <SkillsTab
            skills={skills}
            onToggleSkill={handleToggleSkill}
            onSaveSkill={handleSaveSkill}
            onDeleteSkill={handleDeleteSkill}
            onUseSkillInOrchestrator={() => setActiveTab('orchestrator')}
          />
        )}

        {activeTab === 'connections' && (
          <ConnectionsTab
            activePage={activePage}
            onRefreshPageContext={refreshPageContext}
            workspaceAuth={workspaceAuth}
            onUpdateClientId={handleUpdateClientId}
            onConnectWorkspace={handleConnectWorkspace}
            onDisconnectWorkspace={handleDisconnectWorkspace}
            workspaceError={workspaceError}
          />
        )}
      </main>

      {/* Sensitive Action Confirmation Modal */}
      <ConfirmActionModal confirmation={confirmQueue[0] ?? null} />
    </div>
  );

  if (inElectron) {
    return (
      <div className="flex h-screen w-screen overflow-hidden bg-slate-950">
        <ElectronBrowserPane
          museAccounts={museAccounts}
          selectedMuseId={selectedMuseId}
          onSelectMuseId={setSelectedMuseId}
          onPageNavigated={refreshPageContext}
        />
        {sidePanelContent}
      </div>
    );
  }

  return sidePanelContent;
};

export default App;
