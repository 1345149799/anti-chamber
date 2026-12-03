export type ThemePreference = 'system' | 'light' | 'dark';

export interface WorkspaceEntry {
  id: string;
  name: string;
  path: string;
  color: string;
  addedAt: number;
}

export interface AppSettings {
  agyPath: string;
  defaultCwd: string;
  theme: ThemePreference;
  monoFont: string;
  workspaces: WorkspaceEntry[];
}

export interface AcpModelOption {
  id: string;
  name: string;
  description?: string;
}

export interface AcpModeOption {
  id: string;
  name: string;
  description?: string;
}

export interface AcpConfigOptionValue {
  value: string;
  name: string;
  description?: string;
}

export interface AcpConfigOption {
  id: string;
  name: string;
  description?: string;
  category?: string;
  currentValue?: string;
  options?: AcpConfigOptionValue[];
}

export interface ToolCallDiff {
  path?: string;
  oldText?: string;
  newText?: string;
}

export interface ToolCallBlock {
  kind: 'tool_call';
  toolCallId: string;
  title: string;
  toolKind?: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  rawInput?: unknown;
  rawOutput?: unknown;
  content?: string;
  diff?: ToolCallDiff;
}

export interface TextBlock {
  kind: 'text';
  text: string;
}

export interface ThoughtBlock {
  kind: 'thought';
  text: string;
}

export interface PlanEntry {
  content: string;
  priority?: string;
  status?: 'pending' | 'in_progress' | 'completed';
}

export interface PlanBlock {
  kind: 'plan';
  entries: PlanEntry[];
}

export type MessageBlock = TextBlock | ThoughtBlock | ToolCallBlock | PlanBlock;

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  blocks: MessageBlock[];
  createdAt: number;
  streaming?: boolean;
  error?: string;
}

export interface PermissionOption {
  optionId: string;
  name: string;
  kind?: string;
}

export interface PendingPermission {
  requestId: string;
  sessionId: string;
  toolCallId?: string;
  title: string;
  description?: string;
  rawInput?: unknown;
  options: PermissionOption[];
}

export interface ChatSession {
  id: string;
  title: string;
  cwd: string;
  createdAt: number;
  updatedAt: number;
  currentModeId?: string;
  availableModes: AcpModeOption[];
  currentModelId?: string;
  availableModels: AcpModelOption[];
  configOptions: AcpConfigOption[];
  messages: ChatMessage[];
  busy: boolean;
}

export interface BridgeStatus {
  state: 'disconnected' | 'starting' | 'connected' | 'error';
  agyPath: string;
  agentInfo?: { name?: string; title?: string; version?: string };
  protocolVersion?: number;
  authMethods?: Array<{ id: string; name: string; description?: string }>;
  error?: string;
  stderrTail: string[];
}

export type ServerWsEvent =
  | { type: 'status'; status: BridgeStatus }
  | { type: 'settings'; settings: AppSettings }
  | { type: 'sessions'; sessions: ChatSession[] }
  | { type: 'session_updated'; session: ChatSession }
  | { type: 'session_deleted'; sessionId: string }
  | { type: 'permission_request'; permission: PendingPermission }
  | { type: 'permission_resolved'; requestId: string }
  | { type: 'error'; message: string };
