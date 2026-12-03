const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const { spawn } = require('node:child_process');
const http = require('node:http');
const net = require('node:net');
const path = require('node:path');

const ROOT_DIR = path.resolve(__dirname, '..');
const PREFERRED_PORT = Number(process.env.ANTI_CHAMBER_PORT || 3174);

let mainWindow = null;
let serverProcess = null;
let serverPort = PREFERRED_PORT;
let isQuitting = false;

function isPortAvailable(port) {
  return new Promise((resolve) => {
    const tester = net
      .createServer()
      .once('error', () => resolve(false))
      .once('listening', () => tester.close(() => resolve(true)))
      .listen(port, '127.0.0.1');
  });
}

function findAvailablePort(preferred) {
  return new Promise(async (resolve, reject) => {
    if (await isPortAvailable(preferred)) {
      resolve(preferred);
      return;
    }
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : preferred + 1;
      srv.close(() => resolve(port));
    });
  });
}

function waitForHealth(port, timeoutMs = 20000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      if (Date.now() - started > timeoutMs) {
        reject(new Error(`Timed out waiting for Anti-Chamber bridge on 127.0.0.1:${port}`));
        return;
      }
      const req = http.get(`http://127.0.0.1:${port}/api/health`, (res) => {
        res.resume();
        if (res.statusCode === 200) {
          resolve();
        } else {
          setTimeout(attempt, 200);
        }
      });
      req.on('error', () => setTimeout(attempt, 200));
      req.setTimeout(1500, () => {
        req.destroy();
        setTimeout(attempt, 200);
      });
    };
    attempt();
  });
}

function startBridgeServer(port) {
  const tsxCli = path.join(ROOT_DIR, 'node_modules', 'tsx', 'dist', 'cli.mjs');
  const serverEntry = path.join(ROOT_DIR, 'server', 'index.ts');

  const child = spawn(process.execPath, [tsxCli, serverEntry], {
    cwd: ROOT_DIR,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      PORT: String(port),
      HOST: '127.0.0.1',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  child.stdout?.on('data', (chunk) => {
    process.stdout.write(`[anti-chamber:server] ${chunk.toString()}`);
  });
  child.stderr?.on('data', (chunk) => {
    process.stderr.write(`[anti-chamber:server] ${chunk.toString()}`);
  });
  child.on('exit', (code, signal) => {
    if (!isQuitting) {
      console.error(`[anti-chamber:desktop] Bridge server exited unexpectedly (code=${code}, signal=${signal})`);
    }
    if (serverProcess === child) serverProcess = null;
  });

  serverProcess = child;
  return child;
}

function stopBridgeServer() {
  const child = serverProcess;
  if (!child || !child.pid) return;
  serverProcess = null;

  try {
    if (process.platform === 'win32') {
      spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], {
        stdio: 'ignore',
        windowsHide: true,
      });
    } else {
      child.kill('SIGTERM');
    }
  } catch {
    // ignore cleanup errors
  }
}

function registerIpcHandlers() {
  ipcMain.handle('desktop:pick-directory', async () => {
    const res = await dialog.showOpenDialog(mainWindow || undefined, {
      title: '选择本地项目目录',
      properties: ['openDirectory'],
    });
    if (res.canceled || !res.filePaths?.length) return null;
    return res.filePaths[0];
  });

  ipcMain.handle('desktop:open-external', async (_event, url) => {
    if (typeof url !== 'string') return;
    if (/^https?:\/\//i.test(url)) {
      await shell.openExternal(url);
    }
  });

  ipcMain.handle('desktop:show-item-in-folder', async (_event, filePath) => {
    if (typeof filePath !== 'string' || !filePath.trim()) return;
    shell.showItemInFolder(path.resolve(filePath));
  });
}

async function createMainWindow() {
  serverPort = await findAvailablePort(PREFERRED_PORT);
  startBridgeServer(serverPort);
  await waitForHealth(serverPort);

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 960,
    minHeight: 640,
    title: 'Anti-Chamber',
    autoHideMenuBar: true,
    show: false,
    backgroundColor: '#19191b',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  await mainWindow.loadURL(`http://127.0.0.1:${serverPort}/`);

  if (process.env.ANTI_CHAMBER_SMOKE_TEST === '1') {
    const info = await mainWindow.webContents.executeJavaScript(
      '({ title: document.title, hasDesktop: Boolean(window.antiChamberDesktop?.isElectron), electron: window.antiChamberDesktop?.versions?.electron || null })'
    );
    console.log('[anti-chamber:desktop] SMOKE_OK', JSON.stringify({ port: serverPort, ...info }));
    isQuitting = true;
    stopBridgeServer();
    app.quit();
  }
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    registerIpcHandlers();
    try {
      await createMainWindow();
    } catch (err) {
      console.error('[anti-chamber:desktop] Failed to start:', err);
      dialog.showErrorBox(
        'Anti-Chamber 启动失败',
        err instanceof Error ? err.message : String(err)
      );
      stopBridgeServer();
      app.quit();
    }
  });

  app.on('before-quit', () => {
    isQuitting = true;
    stopBridgeServer();
  });

  app.on('window-all-closed', () => {
    isQuitting = true;
    stopBridgeServer();
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
