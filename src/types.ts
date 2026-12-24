export type GeminiModelId =
  | 'gemini-helium'
  | 'gemini-4-neon'
  | 'gemini-4-carbon'
  | 'gemini-3.5-flash-lite';

export interface MuseAccount {
  id: string;
  name: string;
  role: string;
  email?: string;
  color: string;
  apiKey: string;
  model: GeminiModelId;
  systemPrompt: string;
  isActive: boolean;
  stats: {
    tasksCompleted: number;
    tokensUsed: number;
  };
  createdAt: number;
}

export type SkillCategory =
  | 'research'
  | 'email'
  | 'chrome'
  | 'workspace'
  | 'content'
  | 'coding'
  | 'custom';

export type AgentToolName =
  | 'chrome_get_page_context'
  | 'chrome_inspect_interactive'
  | 'chrome_list_tabs'
  | 'chrome_open_tab'
  | 'chrome_navigate'
  | 'chrome_click_element'
  | 'chrome_fill_input'
  | 'chrome_select_option'
  | 'chrome_scroll'
  | 'chrome_press_key'
  | 'chrome_scrape_elements'
  | 'gmail_list_messages'
  | 'gmail_read_message'
  | 'gmail_send_email'
  | 'calendar_list_events'
  | 'calendar_create_event'
  | 'drive_search_files'
  | 'docs_create_document';

export interface SkillDefinition {
  id: string;
  name: string;
  description: string;
  category: SkillCategory;
  icon: string;
  promptTemplate: string;
  tools: AgentToolName[];
  enabled: boolean;
  isBuiltIn: boolean;
}

export type AgentStatus =
  | 'idle'
  | 'running'
  | 'waiting_confirm'
  | 'completed'
  | 'error';

export interface AgentLogEntry {
  id: string;
  timestamp: number;
  type: 'info' | 'tool_call' | 'tool_result' | 'output' | 'error';
  title: string;
  detail?: string;
}

export interface MuseAgentInstance {
  id: string;
  name: string;
  museAccountId: string;
  skillId: string;
  task: string;
  status: AgentStatus;
  output: string;
  error?: string;
  logs: AgentLogEntry[];
  startedAt: number;
  completedAt?: number;
}

export interface PendingConfirmation {
  id: string;
  agentId: string;
  agentName: string;
  actionType: 'gmail_send_email' | 'calendar_create_event' | 'chrome_click_element' | 'chrome_fill_input';
  title: string;
  target: string;
  summary: string;
  args: Record<string, unknown>;
  resolve: (approved: boolean) => void;
}

export interface ChromePageContext {
  title: string;
  url: string;
  selectedText: string;
  textContent: string;
  linksCount: number;
  formsCount: number;
  tabId?: number;
}

export interface ChromeTabInfo {
  id: number;
  title: string;
  url: string;
  active: boolean;
}

export interface WorkspaceAuthState {
  clientId: string;
  isConnected: boolean;
  userEmail?: string;
  scopes: string[];
  expiresAt?: number;
}
