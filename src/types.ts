export type ThemeMode = 'system' | 'light' | 'dark';
export type UiFontWeight = 'regular' | 'balanced' | 'medium';
export type ContextPanelKind = 'files' | 'diff' | 'terminal' | 'worktrees' | 'browser' | 'pages';

export type BuiltinSidebarSectionId = 'pages' | 'chats' | 'pinned' | 'work' | 'projects';

export interface SidebarSectionFilter {
  states: Array<'running' | 'needs-answer'>;
  pins: string[];
  projectIds: string[];
  activity: 'any' | 'today' | 'week';
  text: string[];
}

export interface CustomSidebarSection {
  kind: 'custom';
  id: string;
  name: string;
  grouping: 'time' | 'project';
  filter: SidebarSectionFilter;
  claims: boolean;
  hideWhenEmpty: boolean;
}

export type SidebarSectionEntry =
  | { kind: 'builtin'; id: BuiltinSidebarSectionId }
  | CustomSidebarSection;

export interface SidebarPinList {
  id: string;
  name: string;
}

export interface WorkspaceEntry {
  id: string;
  name: string;
  path: string;
  color: string;
  addedAt: number;
  sidebarCollapsed?: boolean;
}

export type WorkStatusSectionId =
  | 'pull_requests'
  | 'subagents'
  | 'side_chats'
  | 'background_tasks'
  | 'goals'
  | 'docs'
  | 'artifacts'
  | 'links'
  | 'modified_files'
  | 'uploaded_files'
  | 'skills_used'
  | 'task_progress';

export interface AppSettings {
  agyPath: string;
  defaultCwd: string;
  themeMode: ThemeMode;
  lightThemeId: string;
  darkThemeId: string;
  uiFont: string;
  monoFont: string;
  uiFontWeight: UiFontWeight;
  chatWidth: 'normal' | 'wider';
  compact: boolean;
  sidebarWidth: number;
  workStatusPanelEnabled: boolean;
  workStatusHiddenSections: WorkStatusSectionId[];
  sidebarSections: SidebarSectionEntry[];
  sidebarPinLists: SidebarPinList[];
  hiddenSidebarSections: string[];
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

export interface PromptAttachment {
  id: string;
  kind: 'file' | 'image';
  name: string;
  path?: string;
  mimeType?: string;
  dataUrl?: string;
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
  startedAt?: number;
  endedAt?: number;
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
  attachments?: PromptAttachment[];
  createdAt: number;
  durationMs?: number;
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

export interface TouchedFile {
  path: string;
  kind: 'read' | 'edit' | 'other';
  updatedAt: number;
}

export type SessionScope = 'chat' | 'project';

export interface AcpAvailableCommand {
  name: string;
  description?: string;
}

export interface ContextUsage {
  used: number;
  size: number;
}

export interface ChatSession {
  id: string;
  title: string;
  cwd: string;
  scope?: SessionScope;
  createdAt: number;
  updatedAt: number;
  archived?: boolean;
  pinned?: boolean;
  pinListIds?: string[];
  touchedFiles?: TouchedFile[];
  availableCommands?: AcpAvailableCommand[];
  contextUsage?: ContextUsage;
  lastTurnDurationMs?: number;
  currentModeId?: string;
  availableModes: AcpModeOption[];
  currentModelId?: string;
  availableModels: AcpModelOption[];
  configOptions: AcpConfigOption[];
  messages: ChatMessage[];
  busy: boolean;
}

export interface AcpSessionDefaults {
  currentModeId?: string;
  availableModes: AcpModeOption[];
  currentModelId?: string;
  availableModels: AcpModelOption[];
  configOptions: AcpConfigOption[];
}

export interface BridgeStatus {
  state: 'disconnected' | 'starting' | 'connected' | 'error';
  agyPath: string;
  agentInfo?: { name?: string; title?: string; version?: string };
  protocolVersion?: number;
  authMethods?: Array<{ id: string; name: string; description?: string }>;
  defaults?: AcpSessionDefaults;
  error?: string;
  stderrTail: string[];
}

export interface WorkspaceFileMatch {
  name: string;
  relativePath: string;
  absolutePath: string;
  isDir: boolean;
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
