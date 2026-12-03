import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { EventEmitter } from 'node:events';
import fs from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline';
import type {
  AcpConfigOption,
  AcpModeOption,
  AcpModelOption,
  AcpSessionDefaults,
  BridgeStatus,
  ChatMessage,
  ChatSession,
  MessageBlock,
  PendingPermission,
  PlanEntry,
  PromptAttachment,
  SessionScope,
  ToolCallBlock,
  TouchedFile,
} from '../src/types.js';
import { loadPersistedSessions, savePersistedSessions } from './settings-store.js';

interface JsonRpcRequest {
  jsonrpc: '2.0';
  id: number | string;
  method: string;
  params?: Record<string, unknown>;
}

interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: number | string;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
}

interface JsonRpcNotification {
  jsonrpc: '2.0';
  method: string;
  params?: Record<string, unknown>;
}

type PendingRpc = {
  resolve: (value: unknown) => void;
  reject: (err: Error) => void;
  timer?: NodeJS.Timeout;
};

type PendingPermissionResolver = {
  rpcId: number | string;
  permission: PendingPermission;
};

export class AcpBridge extends EventEmitter {
  private proc: ChildProcessWithoutNullStreams | null = null;
  private nextRpcId = 1;
  private pendingRpc = new Map<number | string, PendingRpc>();
  private pendingPermissions = new Map<string, PendingPermissionResolver>();
  private sessions = new Map<string, ChatSession>();
  private agyPath: string;
  private status: BridgeStatus;
  private saveTimer: NodeJS.Timeout | null = null;

  constructor(agyPath: string) {
    super();
    this.agyPath = agyPath;
    this.status = {
      state: 'disconnected',
      agyPath,
      stderrTail: [],
    };
    for (const session of loadPersistedSessions()) {
      this.sessions.set(session.id, session);
    }
  }

  getStatus(): BridgeStatus {
    return this.status;
  }

  getSessions(): ChatSession[] {
    return Array.from(this.sessions.values()).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  getPendingPermissions(): PendingPermission[] {
    return Array.from(this.pendingPermissions.values()).map((p) => p.permission);
  }

  setAgyPath(nextPath: string) {
    this.agyPath = nextPath;
    this.status = { ...this.status, agyPath: nextPath };
    this.emit('status', this.status);
  }

  private schedulePersist() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      savePersistedSessions(this.getSessions());
    }, 300);
  }

  private updateStatus(patch: Partial<BridgeStatus>) {
    this.status = { ...this.status, ...patch };
    this.emit('status', this.status);
  }

  async connect(): Promise<BridgeStatus> {
    if (this.proc && this.status.state === 'connected') {
      return this.status;
    }
    await this.disconnect();

    this.updateStatus({ state: 'starting', error: undefined, stderrTail: [] });

    try {
      const child = spawn(this.agyPath, ['acp', '--stdio'], {
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
        env: { ...process.env },
      });
      this.proc = child;

      const rl = readline.createInterface({ input: child.stdout, crlfDelay: Infinity });
      rl.on('line', (line) => {
        const trimmed = line.trim();
        if (!trimmed) return;
        this.handleIncomingLine(trimmed);
      });

      child.stderr.on('data', (chunk: Buffer) => {
        const lines = chunk
          .toString('utf8')
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        if (lines.length === 0) return;
        const nextTail = [...this.status.stderrTail, ...lines].slice(-40);
        this.updateStatus({ stderrTail: nextTail });
      });

      child.on('error', (err) => {
        this.rejectAllPending(err);
        this.proc = null;
        this.updateStatus({ state: 'error', error: `无法启动 agy acp: ${err.message}` });
      });

      child.on('exit', (code, signal) => {
        const msg = `agy acp 进程已退出 (code=${code ?? 'null'}, signal=${signal ?? 'none'})`;
        this.rejectAllPending(new Error(msg));
        this.proc = null;
        if (this.status.state !== 'disconnected') {
          this.updateStatus({ state: 'error', error: msg });
        }
      });

      const initResult = (await this.sendRequest(
        'initialize',
        {
          protocolVersion: 1,
          clientCapabilities: {
            fs: {
              readTextFile: true,
              writeTextFile: true,
            },
            terminal: false,
          },
          clientInfo: {
            name: 'anti-chamber',
            title: 'Anti-Chamber',
            version: '0.2.0',
          },
        },
        20000
      )) as Record<string, unknown>;

      this.updateStatus({
        state: 'connected',
        error: undefined,
        protocolVersion: typeof initResult?.protocolVersion === 'number' ? initResult.protocolVersion : 1,
        agentInfo: (initResult?.agentInfo as BridgeStatus['agentInfo']) || { name: 'antigravity' },
        authMethods: Array.isArray(initResult?.authMethods)
          ? (initResult.authMethods as BridgeStatus['authMethods'])
          : undefined,
      });

      // Silently probe default models/modes/configOptions once so Draft mode always has full controls even with 0 sessions
      void this.probeDefaults();

      return this.status;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.updateStatus({ state: 'error', error: message });
      throw err;
    }
  }

  async disconnect(): Promise<void> {
    if (this.proc) {
      const child = this.proc;
      this.proc = null;
      this.rejectAllPending(new Error('ACP bridge disconnected'));
      try {
        child.kill();
      } catch {
        // ignore
      }
    }
    this.updateStatus({ state: 'disconnected', error: undefined });
  }

  private rejectAllPending(err: Error) {
    for (const pending of this.pendingRpc.values()) {
      if (pending.timer) clearTimeout(pending.timer);
      pending.reject(err);
    }
    this.pendingRpc.clear();
  }

  private writeJson(payload: unknown) {
    if (!this.proc || !this.proc.stdin.writable) {
      throw new Error('agy acp 未连接，请先连接或检查 agy 路径与登录态');
    }
    this.proc.stdin.write(`${JSON.stringify(payload)}\n`, 'utf8');
  }

  private sendRequest(method: string, params?: Record<string, unknown>, timeoutMs = 120000): Promise<unknown> {
    const id = this.nextRpcId++;
    const req: JsonRpcRequest = { jsonrpc: '2.0', id, method, ...(params ? { params } : {}) };

    return new Promise((resolve, reject) => {
      const timer =
        timeoutMs > 0
          ? setTimeout(() => {
              this.pendingRpc.delete(id);
              reject(new Error(`ACP 请求超时: ${method}`));
            }, timeoutMs)
          : undefined;

      this.pendingRpc.set(id, { resolve, reject, timer });
      try {
        this.writeJson(req);
      } catch (err) {
        if (timer) clearTimeout(timer);
        this.pendingRpc.delete(id);
        reject(err instanceof Error ? err : new Error(String(err)));
      }
    });
  }

  private sendNotification(method: string, params?: Record<string, unknown>) {
    const note: JsonRpcNotification = { jsonrpc: '2.0', method, ...(params ? { params } : {}) };
    this.writeJson(note);
  }

  private sendResponse(id: number | string, result?: unknown, error?: { code: number; message: string }) {
    const res: JsonRpcResponse = error
      ? { jsonrpc: '2.0', id, error }
      : { jsonrpc: '2.0', id, result: result ?? {} };
    this.writeJson(res);
  }

  private handleIncomingLine(line: string) {
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(line) as Record<string, unknown>;
    } catch {
      return;
    }

    if ('id' in msg && !('method' in msg)) {
      const id = msg.id as number | string;
      const pending = this.pendingRpc.get(id);
      if (!pending) return;
      this.pendingRpc.delete(id);
      if (pending.timer) clearTimeout(pending.timer);
      if (msg.error && typeof msg.error === 'object') {
        const e = msg.error as { code?: number; message?: string };
        pending.reject(new Error(e.message || `ACP error (${e.code ?? 'unknown'})`));
      } else {
        pending.resolve(msg.result);
      }
      return;
    }

    if ('id' in msg && typeof msg.method === 'string') {
      void this.handleAgentRequest(msg.id as number | string, msg.method, (msg.params as Record<string, unknown>) || {});
      return;
    }

    if (typeof msg.method === 'string') {
      this.handleAgentNotification(msg.method, (msg.params as Record<string, unknown>) || {});
    }
  }

  private async handleAgentRequest(id: number | string, method: string, params: Record<string, unknown>) {
    if (method === 'session/request_permission') {
      const sessionId = String(params.sessionId || '');
      const toolCall = (params.toolCall as Record<string, unknown>) || {};
      const rawOptions = Array.isArray(params.options) ? (params.options as Array<Record<string, unknown>>) : [];
      const requestId = `perm_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      const permission: PendingPermission = {
        requestId,
        sessionId,
        toolCallId: typeof toolCall.toolCallId === 'string' ? toolCall.toolCallId : undefined,
        title: String(toolCall.title || params.title || '请求工具执行权限'),
        description: typeof toolCall.kind === 'string' ? toolCall.kind : undefined,
        rawInput: toolCall.rawInput,
        options:
          rawOptions.length > 0
            ? rawOptions.map((o) => ({
                optionId: String(o.optionId || o.id || 'allow_once'),
                name: String(o.name || o.label || o.optionId || '允许'),
                kind: typeof o.kind === 'string' ? o.kind : undefined,
              }))
            : [
                { optionId: 'allow_once', name: '允许本次', kind: 'allow_once' },
                { optionId: 'reject_once', name: '拒绝', kind: 'reject_once' },
              ],
      };

      this.pendingPermissions.set(requestId, { rpcId: id, permission });
      this.emit('permission_request', permission);
      return;
    }

    if (method === 'fs/read_text_file') {
      try {
        const filePath = String(params.path || '');
        const text = await fs.readFile(filePath, 'utf8');
        this.sendResponse(id, { content: text });
      } catch (err) {
        this.sendResponse(id, undefined, {
          code: -32000,
          message: err instanceof Error ? err.message : String(err),
        });
      }
      return;
    }

    if (method === 'fs/write_text_file') {
      try {
        const filePath = String(params.path || '');
        const content = String(params.content ?? '');
        await fs.mkdir(path.dirname(filePath), { recursive: true });
        await fs.writeFile(filePath, content, 'utf8');
        this.sendResponse(id, {});
      } catch (err) {
        this.sendResponse(id, undefined, {
          code: -32000,
          message: err instanceof Error ? err.message : String(err),
        });
      }
      return;
    }

    this.sendResponse(id, undefined, { code: -32601, message: `Unsupported client method: ${method}` });
  }

  resolvePermission(requestId: string, optionId: string | null) {
    const entry = this.pendingPermissions.get(requestId);
    if (!entry) return false;
    this.pendingPermissions.delete(requestId);
    if (optionId) {
      this.sendResponse(entry.rpcId, { outcome: { outcome: 'selected', optionId } });
    } else {
      this.sendResponse(entry.rpcId, { outcome: { outcome: 'cancelled' } });
    }
    this.emit('permission_resolved', requestId);
    return true;
  }

  private recordTouchedFile(session: ChatSession, filePath: string | undefined, kind: TouchedFile['kind']) {
    if (!filePath || !filePath.trim()) return;
    const list = session.touchedFiles ? [...session.touchedFiles] : [];
    const idx = list.findIndex((f) => f.path.toLowerCase() === filePath.toLowerCase());
    if (idx >= 0) {
      list[idx] = {
        path: filePath,
        kind: list[idx].kind === 'edit' || kind === 'edit' ? 'edit' : kind,
        updatedAt: Date.now(),
      };
    } else {
      list.unshift({ path: filePath, kind, updatedAt: Date.now() });
    }
    session.touchedFiles = list.slice(0, 40);
  }

  private handleAgentNotification(method: string, params: Record<string, unknown>) {
    if (method !== 'session/update') return;
    const sessionId = String(params.sessionId || '');
    const update = (params.update as Record<string, unknown>) || params;
    const session = this.sessions.get(sessionId);
    if (!session) return;

    const kind = String(update.sessionUpdate || update.type || '');

    if (kind === 'agent_message_chunk' || kind === 'agent_thought_chunk') {
      const content = update.content as Record<string, unknown> | undefined;
      const chunkText =
        typeof content?.text === 'string'
          ? content.text
          : typeof update.text === 'string'
            ? update.text
            : '';
      if (chunkText) {
        const assistant = this.ensureStreamingAssistant(session);
        const blockKind = kind === 'agent_thought_chunk' ? 'thought' : 'text';
        const last = assistant.blocks[assistant.blocks.length - 1];
        if (last && last.kind === blockKind) {
          last.text += chunkText;
        } else {
          assistant.blocks.push({ kind: blockKind, text: chunkText });
        }
      }
    } else if (kind === 'tool_call' || kind === 'tool_call_update') {
      const assistant = this.ensureStreamingAssistant(session);
      const toolCallId = String(update.toolCallId || `tc_${Date.now()}`);
      const existing = assistant.blocks.find(
        (b): b is ToolCallBlock => b.kind === 'tool_call' && b.toolCallId === toolCallId
      );

      const extractedText = this.extractToolContent(update.content);
      const extractedDiff = this.extractToolDiff(update.content);
      const status = this.normalizeToolStatus(update.status);
      const rawInput = update.rawInput as Record<string, unknown> | undefined;
      const inferredPath =
        extractedDiff?.path ||
        (typeof rawInput?.path === 'string' ? rawInput.path : undefined) ||
        (typeof rawInput?.Path === 'string' ? rawInput.Path : undefined) ||
        (typeof rawInput?.file_path === 'string' ? rawInput.file_path : undefined);

      if (inferredPath) {
        const tKind: TouchedFile['kind'] =
          extractedDiff || update.kind === 'edit' ? 'edit' : update.kind === 'read' ? 'read' : 'other';
        this.recordTouchedFile(session, inferredPath, tKind);
      }

      if (existing) {
        if (typeof update.title === 'string' && update.title) existing.title = update.title;
        if (typeof update.kind === 'string' && update.kind) existing.toolKind = update.kind;
        if (status) {
          existing.status = status;
          if ((status === 'completed' || status === 'failed') && !existing.endedAt) {
            existing.endedAt = Date.now();
          }
        }
        if (update.rawInput !== undefined) existing.rawInput = update.rawInput;
        if (update.rawOutput !== undefined) existing.rawOutput = update.rawOutput;
        if (extractedText) existing.content = extractedText;
        if (extractedDiff) existing.diff = extractedDiff;
      } else {
        const now = Date.now();
        const initialStatus = status || 'in_progress';
        assistant.blocks.push({
          kind: 'tool_call',
          toolCallId,
          title: String(update.title || update.kind || '工具调用'),
          toolKind: typeof update.kind === 'string' ? update.kind : undefined,
          status: initialStatus,
          startedAt: now,
          endedAt: initialStatus === 'completed' || initialStatus === 'failed' ? now : undefined,
          rawInput: update.rawInput,
          rawOutput: update.rawOutput,
          content: extractedText,
          diff: extractedDiff,
        });
      }
    } else if (kind === 'plan' && Array.isArray(update.entries)) {
      const assistant = this.ensureStreamingAssistant(session);
      const entries: PlanEntry[] = (update.entries as Array<Record<string, unknown>>).map((e) => ({
        content: String(e.content || ''),
        priority: typeof e.priority === 'string' ? e.priority : undefined,
        status:
          e.status === 'completed' || e.status === 'in_progress' || e.status === 'pending'
            ? e.status
            : 'pending',
      }));
      const idx = assistant.blocks.findIndex((b) => b.kind === 'plan');
      if (idx >= 0) {
        assistant.blocks[idx] = { kind: 'plan', entries };
      } else {
        assistant.blocks.push({ kind: 'plan', entries });
      }
    } else if (kind === 'available_commands_update' && Array.isArray(update.availableCommands)) {
      session.availableCommands = (update.availableCommands as Array<Record<string, unknown>>).map((c) => ({
        name: String(c.name || ''),
        description: typeof c.description === 'string' ? c.description : undefined,
      }));
    } else if (kind === 'usage_update' && typeof update.used === 'number' && typeof update.size === 'number') {
      session.contextUsage = { used: update.used, size: update.size };
    } else if (kind === 'current_mode_update' && typeof update.currentModeId === 'string') {
      session.currentModeId = update.currentModeId;
    } else if (kind === 'config_option_update' && Array.isArray(update.configOptions)) {
      session.configOptions = this.parseConfigOptions(update.configOptions);
    }

    session.updatedAt = Date.now();
    this.emit('session_updated', session);
    this.schedulePersist();
  }

  private extractToolContent(content: unknown): string | undefined {
    if (!content) return undefined;
    if (typeof content === 'string') return content;
    if (Array.isArray(content)) {
      const parts: string[] = [];
      for (const item of content) {
        if (!item || typeof item !== 'object') continue;
        const obj = item as Record<string, unknown>;
        if (obj.type === 'content' && obj.content && typeof obj.content === 'object') {
          const inner = obj.content as Record<string, unknown>;
          if (typeof inner.text === 'string') parts.push(inner.text);
        } else if (typeof obj.text === 'string') {
          parts.push(obj.text);
        }
      }
      return parts.length > 0 ? parts.join('\n') : undefined;
    }
    return undefined;
  }

  private extractToolDiff(content: unknown): ToolCallBlock['diff'] | undefined {
    if (!Array.isArray(content)) return undefined;
    for (const item of content) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      if (obj.type === 'diff') {
        return {
          path: typeof obj.path === 'string' ? obj.path : undefined,
          oldText: typeof obj.oldText === 'string' ? obj.oldText : undefined,
          newText: typeof obj.newText === 'string' ? obj.newText : undefined,
        };
      }
    }
    return undefined;
  }

  private normalizeToolStatus(status: unknown): ToolCallBlock['status'] | undefined {
    if (status === 'pending' || status === 'in_progress' || status === 'completed' || status === 'failed') {
      return status;
    }
    if (status === 'error') return 'failed';
    return undefined;
  }

  private ensureStreamingAssistant(session: ChatSession): ChatMessage {
    const last = session.messages[session.messages.length - 1];
    if (last && last.role === 'assistant' && last.streaming) {
      return last;
    }
    const msg: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      role: 'assistant',
      blocks: [],
      createdAt: Date.now(),
      streaming: true,
    };
    session.messages.push(msg);
    return msg;
  }

  private parseModes(raw: unknown): { currentModeId?: string; availableModes: AcpModeOption[] } {
    if (!raw || typeof raw !== 'object') return { availableModes: [] };
    const obj = raw as Record<string, unknown>;
    const list = Array.isArray(obj.availableModes) ? (obj.availableModes as Array<Record<string, unknown>>) : [];
    return {
      currentModeId: typeof obj.currentModeId === 'string' ? obj.currentModeId : undefined,
      availableModes: list.map((m) => ({
        id: String(m.id || ''),
        name: String(m.name || m.id || ''),
        description: typeof m.description === 'string' ? m.description : undefined,
      })),
    };
  }

  private parseModels(raw: unknown): { currentModelId?: string; availableModels: AcpModelOption[] } {
    if (!raw || typeof raw !== 'object') return { availableModels: [] };
    const obj = raw as Record<string, unknown>;
    const list = Array.isArray(obj.availableModels) ? (obj.availableModels as Array<Record<string, unknown>>) : [];
    return {
      currentModelId: typeof obj.currentModelId === 'string' ? obj.currentModelId : undefined,
      availableModels: list.map((m) => ({
        id: String(m.modelId || m.id || ''),
        name: String(m.name || m.modelId || m.id || ''),
        description: typeof m.description === 'string' ? m.description : undefined,
      })),
    };
  }

  private parseConfigOptions(raw: unknown): AcpConfigOption[] {
    if (!Array.isArray(raw)) return [];
    return (raw as Array<Record<string, unknown>>).map((c) => ({
      id: String(c.id || ''),
      name: String(c.name || c.id || ''),
      description: typeof c.description === 'string' ? c.description : undefined,
      category: typeof c.category === 'string' ? c.category : undefined,
      currentValue: typeof c.currentValue === 'string' ? c.currentValue : undefined,
      options: Array.isArray(c.options)
        ? (c.options as Array<Record<string, unknown>>).map((o) => ({
            value: String(o.value || ''),
            name: String(o.name || o.value || ''),
            description: typeof o.description === 'string' ? o.description : undefined,
          }))
        : undefined,
    }));
  }

  private async probeDefaults(): Promise<void> {
    try {
      const res = (await this.sendRequest(
        'session/new',
        { cwd: process.cwd(), mcpServers: [] },
        15000
      )) as Record<string, unknown>;
      const modes = this.parseModes(res.modes);
      const models = this.parseModels(res.models);
      const configOptions = this.parseConfigOptions(res.configOptions);
      const defaults: AcpSessionDefaults = {
        currentModeId: modes.currentModeId,
        availableModes: modes.availableModes,
        currentModelId: models.currentModelId,
        availableModels: models.availableModels,
        configOptions,
      };
      this.updateStatus({ defaults });
    } catch {
      // Non-fatal: user may not be logged in yet
    }
  }

  async createSession(
    cwd: string,
    scope: SessionScope = 'chat',
    initialPrefs?: {
      modeId?: string;
      modelId?: string;
      configValues?: Record<string, string>;
    }
  ): Promise<ChatSession> {
    if (this.status.state !== 'connected') {
      await this.connect();
    }

    const res = (await this.sendRequest('session/new', {
      cwd,
      mcpServers: [],
    })) as Record<string, unknown>;

    const sessionId = String(res.sessionId || `ses_${Date.now()}`);
    const modes = this.parseModes(res.modes);
    const models = this.parseModels(res.models);
    const configOptions = this.parseConfigOptions(res.configOptions);

    // Keep status.defaults fresh whenever a session is created
    this.updateStatus({
      defaults: {
        currentModeId: modes.currentModeId,
        availableModes: modes.availableModes,
        currentModelId: models.currentModelId,
        availableModels: models.availableModels,
        configOptions,
      },
    });

    const session: ChatSession = {
      id: sessionId,
      title: '新对话',
      cwd,
      scope,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      archived: false,
      pinned: false,
      pinListIds: [],
      touchedFiles: [],
      currentModeId: modes.currentModeId,
      availableModes: modes.availableModes,
      currentModelId: models.currentModelId,
      availableModels: models.availableModels,
      configOptions,
      messages: [],
      busy: false,
    };

    this.sessions.set(session.id, session);

    // Apply any model/mode/config options chosen while in Draft mode before first prompt
    if (initialPrefs) {
      if (initialPrefs.configValues && Object.keys(initialPrefs.configValues).length > 0) {
        for (const [configId, value] of Object.entries(initialPrefs.configValues)) {
          const opt = session.configOptions.find((c) => c.id === configId);
          if (opt && value && opt.currentValue !== value) {
            try {
              await this.setSessionConfig(session.id, configId, value);
            } catch {
              // ignore unsupported draft override
            }
          }
        }
      }
      if (initialPrefs.modeId && session.currentModeId !== initialPrefs.modeId) {
        try {
          await this.setSessionMode(session.id, initialPrefs.modeId);
        } catch {
          // ignore
        }
      }
      if (initialPrefs.modelId && session.currentModelId !== initialPrefs.modelId) {
        try {
          await this.setSessionModel(session.id, initialPrefs.modelId);
        } catch {
          // ignore
        }
      }
    }

    this.emit('session_updated', session);
    return session;
  }

  patchSession(
    sessionId: string,
    patch: Partial<Pick<ChatSession, 'title' | 'pinned' | 'pinListIds' | 'archived'>>
  ): ChatSession | null {
    const session = this.sessions.get(sessionId);
    if (!session) return null;
    if (typeof patch.title === 'string' && patch.title.trim()) session.title = patch.title.trim();
    if (typeof patch.pinned === 'boolean') session.pinned = patch.pinned;
    if (Array.isArray(patch.pinListIds)) session.pinListIds = patch.pinListIds;
    if (typeof patch.archived === 'boolean') session.archived = patch.archived;
    session.updatedAt = Date.now();
    this.emit('session_updated', session);
    this.schedulePersist();
    return session;
  }

  deleteSession(sessionId: string): boolean {
    const deleted = this.sessions.delete(sessionId);
    if (deleted) {
      this.emit('session_deleted', sessionId);
      this.schedulePersist();
    }
    return deleted;
  }

  async setSessionMode(sessionId: string, modeId: string): Promise<ChatSession> {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error('会话不存在');
    await this.sendRequest('session/set_mode', { sessionId, modeId });
    session.currentModeId = modeId;
    session.updatedAt = Date.now();
    this.emit('session_updated', session);
    this.schedulePersist();
    return session;
  }

  async setSessionConfig(sessionId: string, configId: string, value: string): Promise<ChatSession> {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error('会话不存在');
    const res = (await this.sendRequest('session/set_config_option', {
      sessionId,
      configId,
      value,
    })) as Record<string, unknown>;

    if (Array.isArray(res?.configOptions)) {
      session.configOptions = this.parseConfigOptions(res.configOptions);
    } else {
      session.configOptions = session.configOptions.map((c) =>
        c.id === configId ? { ...c, currentValue: value } : c
      );
    }
    session.updatedAt = Date.now();
    this.emit('session_updated', session);
    this.schedulePersist();
    return session;
  }

  async setSessionModel(sessionId: string, modelId: string): Promise<ChatSession> {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error('会话不存在');
    await this.sendRequest('session/set_model', { sessionId, modelId });
    session.currentModelId = modelId;
    session.updatedAt = Date.now();
    this.emit('session_updated', session);
    this.schedulePersist();
    return session;
  }

  async sendPrompt(sessionId: string, text: string, attachments: PromptAttachment[] = []): Promise<ChatSession> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error('会话不存在');
    }
    if (this.status.state !== 'connected') {
      await this.connect();
    }

    const userMsg: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      role: 'user',
      blocks: [{ kind: 'text', text }],
      attachments: attachments.length > 0 ? attachments : undefined,
      createdAt: Date.now(),
    };
    session.messages.push(userMsg);
    if (session.title === '新对话' && text.trim()) {
      session.title = text.trim().replace(/\s+/g, ' ').slice(0, 48);
    }
    session.busy = true;
    session.updatedAt = Date.now();
    this.emit('session_updated', session);
    this.schedulePersist();

    const promptBlocks: Array<Record<string, unknown>> = [];
    const fileRefs: string[] = [];

    for (const att of attachments) {
      if (att.kind === 'image' && att.dataUrl) {
        const match = /^data:([^;]+);base64,(.+)$/.exec(att.dataUrl);
        if (match) {
          promptBlocks.push({
            type: 'image',
            mimeType: att.mimeType || match[1],
            data: match[2],
          });
        }
      } else if (att.kind === 'file' && att.path) {
        fileRefs.push(att.path);
        this.recordTouchedFile(session, att.path, 'read');
      }
    }

    const combinedText =
      fileRefs.length > 0
        ? `[Referenced workspace files:\n${fileRefs.map((p) => `- ${p}`).join('\n')}\n]\n\n${text}`
        : text;
    promptBlocks.unshift({ type: 'text', text: combinedText });

    const startedAt = Date.now();
    try {
      await this.sendRequest(
        'session/prompt',
        {
          sessionId,
          prompt: promptBlocks,
        },
        0
      );
    } catch (err) {
      const assistant = this.ensureStreamingAssistant(session);
      assistant.error = err instanceof Error ? err.message : String(err);
    } finally {
      const durationMs = Date.now() - startedAt;
      session.busy = false;
      session.lastTurnDurationMs = durationMs;
      const last = session.messages[session.messages.length - 1];
      if (last && last.role === 'assistant') {
        last.streaming = false;
        last.durationMs = durationMs;
        if (!last.error) {
          last.blocks = last.blocks.map((b: MessageBlock) =>
            b.kind === 'tool_call' && b.status === 'in_progress' ? { ...b, status: 'completed' } : b
          );
        }
      }
      session.updatedAt = Date.now();
      this.emit('session_updated', session);
      this.schedulePersist();
    }

    return session;
  }

  cancelPrompt(sessionId: string) {
    if (this.status.state !== 'connected') return;
    this.sendNotification('session/cancel', { sessionId });
  }
}
