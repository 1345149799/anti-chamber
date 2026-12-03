# Anti-Chamber

OpenChamber-inspired web UI for **Google Antigravity** over the official **Agent Client Protocol (`agy acp`)**.

## Features

- **Native ACP Bridge (`server/acp-bridge.ts`)**: Spawns `agy acp --stdio`, handles JSON-RPC 2.0 `initialize`, `session/new`, `session/prompt`, `session/cancel`, `session/set_mode`, `session/set_model`, `session/set_config_option`, streaming `session/update` (text, thinking, tool calls, diffs, plans), and interactive `session/request_permission` approvals.
- **Persistent History with Tool & Diff Replay**: Saves local sessions to `~/.config/anti-chamber/sessions.json` so tool call cards and diffs survive reloads.
- **OpenChamber Visual System**:
  - **Light theme**: `jetbrains-light` (`#FFFFFF` canvas, `#F9F9F9` sidebar, `#195ce3` accent, `#e7edfb` user bubbles, `#067D17` inline code)
  - **Dark theme**: `openchamber-dark` (`#120f0e` warm ink canvas, `#0e0c0b` sidebar, `#da7c47` accent, `#2d1c12` user bubbles, `#99b985` inline code)
  - Supports `Maple Mono NF CN` + `Noto Sans SC` typography.

## Quick Start

1. Make sure Antigravity CLI (`agy`) is logged in:
   ```bash
   agy acp --login
   ```
2. Install dependencies & run in development mode:
   ```bash
   npm install
   npm run dev
   ```
   - Web UI: `http://127.0.0.1:5174`
   - ACP Bridge API/WS: `http://127.0.0.1:3174`
3. Production build & run:
   ```bash
   npm run build
   npm start
   ```
   Then open `http://127.0.0.1:3174`.
