# Anti-Chamber

OpenChamber-grade web UI for **Google Antigravity** powered by the official **Agent Client Protocol (`agy acp`)**.

## Highlights

- **OpenChamber Visual & Motion System**:
  - 12 ported OpenChamber theme presets (default Light: `jetbrains-light`, default Dark: `openchamber-dark`, plus `openchamber-light`, `jetbrains-dark`, `flexoki`, `github`, `catppuccin`, `vercel`, `tokyonight`)
  - Physical spring transitions ported from OpenChamber (`framer-motion`), tactile hairline elevation, `Maple Mono NF CN` + `Noto Sans SC` typography, syntax highlighting, KaTeX math rendering, and Sonner toasts
- **Multi-Function Session Sidebar (`sidebarSections`)**:
  - Resizable sidebar width, collapsible sections, drag-and-drop section reordering (`@dnd-kit`)
  - Built-in sections (`pages`, `chats`, `pinned`, `work`, `projects`) + user-defined custom filter sections
  - Inline session rename, pin/unpin, archive/restore, search, and color-coded workspace folders
- **Docked Right `WorkStatusPanel`**:
  - Live ACP execution state, model/mode telemetry, Plan progress bar, recent tool activity, auto-tracked touched files, and per-section visibility controls
- **Multimodal Composer & Global Command Palette**:
  - `@file` fuzzy workspace mention autocomplete, clipboard screenshot paste / drag-drop image attachments sent via ACP multimodal prompt blocks
  - `Ctrl+K` / `⌘K` command palette (`cmdk`), `Ctrl+B` sidebar toggle, `Ctrl+J` work status toggle, `Ctrl+,` dual-column settings modal
- **Native ACP Bridge (`server/acp-bridge.ts`)**:
  - Spawns `agy acp --stdio`, speaks JSON-RPC 2.0 (`initialize`, `session/new`, `session/prompt`, `session/cancel`, `session/set_mode`, `session/set_model`, `session/set_config_option`, `session/request_permission`)
  - Persists settings and full session history (including tool cards & diffs) independently under `~/.config/anti-chamber/`

## Quick Start

1. Authenticate Antigravity CLI once:
   ```bash
   agy acp --login
   ```
2. Install & build:
   ```bash
   npm install
   npm run build
   npm start
   ```
3. Open `http://127.0.0.1:3174` (or run `npm run dev` and open `http://127.0.0.1:5174` for hot reload).

## Credits & License

UI design language, theme presets, spring curves, sidebar section model, and work status panel layout are adapted from [btriapitsyn/openchamber](https://github.com/btriapitsyn/openchamber) under the MIT License.
