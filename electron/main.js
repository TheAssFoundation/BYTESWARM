'use strict';
// Byte Swarm desktop shell.
// Serves the game's own files from disk over a private app:// origin, so it runs
// fully offline. No network access, no telemetry, no crash reporting, no updater.

const { app, BrowserWindow, Menu, protocol, session, shell, powerSaveBlocker } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const SCHEME = 'app';
const HOST = 'byteswarm';
const ORIGIN = `${SCHEME}://${HOST}`;
const START_PAGE = 'BYTESWARM.html';

// Game files: BYTESWARM_GAME_DIR, else ./game next to this file (installed layout),
// else the repository root one level up (running from a checkout).
function findGameDir() {
  const candidates = [process.env.BYTESWARM_GAME_DIR, path.join(__dirname, 'game'), path.resolve(__dirname, '..')];
  for (const dir of candidates) {
    if (dir && fs.existsSync(path.join(dir, START_PAGE))) return fs.realpathSync(dir);
  }
  throw new Error(`Byte Swarm game files not found (looked for ${START_PAGE} in: ${candidates.filter(Boolean).join(', ')})`);
}
const GAME_DIR = findGameDir();

// No background calls home from Chromium itself (component updates, field trials).
app.commandLine.appendSwitch('disable-component-update');
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('disable-domain-reliability');

// One stable profile folder (~/.config/byteswarm), so saves survive updates.
app.setPath('userData', path.join(app.getPath('appData'), 'byteswarm'));
app.setName('Byte Swarm');

protocol.registerSchemesAsPrivileged([{
  scheme: SCHEME,
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true, codeCache: true }
}]);

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.bmp': 'image/bmp', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
  '.m4a': 'audio/mp4', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
  '.glsl': 'text/plain; charset=utf-8', '.wasm': 'application/wasm'
};

function resolveRequest(url) {
  let rel;
  try { rel = decodeURIComponent(new URL(url).pathname); } catch (_) { return null; }
  const file = path.resolve(GAME_DIR, '.' + path.posix.normalize('/' + rel));
  if (file !== GAME_DIR && !file.startsWith(GAME_DIR + path.sep)) return null;
  let stat;
  try { stat = fs.statSync(file); } catch (_) { return null; }
  if (stat.isDirectory()) {
    const index = path.join(file, file === GAME_DIR ? START_PAGE : 'index.html');
    try { return { file: index, stat: fs.statSync(index) }; } catch (_) { return null; }
  }
  return stat.isFile() ? { file, stat } : null;
}

function serve(request) {
  const hit = resolveRequest(request.url);
  if (!hit) return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain' } });
  const { file, stat } = hit;
  const headers = {
    'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
    'accept-ranges': 'bytes',
    'cache-control': 'no-cache'
  };
  if (request.method === 'HEAD') return new Response(null, { status: 200, headers: { ...headers, 'content-length': String(stat.size) } });
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || '');
  if (range && stat.size > 0) {
    let start = range[1] === '' ? Math.max(0, stat.size - Number(range[2])) : Number(range[1]);
    let end = range[1] === '' || range[2] === '' ? stat.size - 1 : Math.min(Number(range[2]), stat.size - 1);
    if (start > end || start >= stat.size) {
      return new Response(null, { status: 416, headers: { ...headers, 'content-range': `bytes */${stat.size}` } });
    }
    return new Response(fs.createReadStream(file, { start, end }), {
      status: 206,
      headers: { ...headers, 'content-length': String(end - start + 1), 'content-range': `bytes ${start}-${end}/${stat.size}` }
    });
  }
  return new Response(fs.createReadStream(file), { status: 200, headers: { ...headers, 'content-length': String(stat.size) } });
}

// Window size and fullscreen are remembered between launches.
const stateFile = () => path.join(app.getPath('userData'), 'window-state.json');
function loadState() {
  try { return JSON.parse(fs.readFileSync(stateFile(), 'utf8')); } catch (_) { return {}; }
}
function saveState(win) {
  if (win.isDestroyed()) return;
  const b = win.getNormalBounds();
  const state = { width: b.width, height: b.height, x: b.x, y: b.y, maximized: win.isMaximized(), fullscreen: win.isFullScreen() };
  try { fs.mkdirSync(app.getPath('userData'), { recursive: true }); fs.writeFileSync(stateFile(), JSON.stringify(state)); } catch (_) {}
}

function isOwnUrl(url) {
  try { const u = new URL(url); return u.protocol === SCHEME + ':' && u.host === HOST; } catch (_) { return false; }
}
function openOutside(url) {
  // Only web links (credits, licenses) leave the app, and they open in the system browser.
  try { if (/^https?:$/.test(new URL(url).protocol)) shell.openExternal(url); } catch (_) {}
}
// The forum needs its online server, so it opens on byteswarm.net in the system browser.
function isOnlineOnly(url) {
  try { return isOwnUrl(url) && new URL(url).pathname.startsWith('/forum'); } catch (_) { return false; }
}
function routeLink(url) {
  if (isOnlineOnly(url)) { const u = new URL(url); openOutside(`https://byteswarm.net${u.pathname}${u.search}${u.hash}`); }
  else openOutside(url);
}

// Every page (the game and the source/privacy/about pages it opens) follows the same rules:
// the game's own pages open in a separate window so the game keeps running, everything else
// goes to the system browser.
app.on('web-contents-created', (_event, contents) => {
  contents.setWindowOpenHandler(({ url }) => {
    if (isOwnUrl(url) && !isOnlineOnly(url)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 1100, height: 800, autoHideMenuBar: true, backgroundColor: '#05070e',
          icon: fs.existsSync(path.join(__dirname, 'icon.png')) ? path.join(__dirname, 'icon.png') : undefined,
          webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false }
        }
      };
    }
    routeLink(url);
    return { action: 'deny' };
  });
  contents.on('will-navigate', (event, url) => {
    // "Play" links on the side pages go back to the one game window instead of starting a second game.
    if (isOwnUrl(url) && mainWindow && contents !== mainWindow.webContents && ['/', `/${START_PAGE}`, '/index.html'].includes(new URL(url).pathname)) {
      event.preventDefault();
      mainWindow.focus();
      BrowserWindow.fromWebContents(contents)?.close();
      return;
    }
    if (isOwnUrl(url) && !isOnlineOnly(url)) return;
    event.preventDefault();
    routeLink(url);
  });
});

let mainWindow = null;
let wakeLock = -1;

function createWindow() {
  const s = loadState();
  const args = process.argv.slice(1);
  const forceFullscreen = args.includes('--fullscreen');
  const forceWindowed = args.includes('--windowed');
  const iconPath = path.join(__dirname, 'icon.png');

  mainWindow = new BrowserWindow({
    width: s.width || 1280,
    height: s.height || 720,
    x: Number.isFinite(s.x) ? s.x : undefined,
    y: Number.isFinite(s.y) ? s.y : undefined,
    minWidth: 640,
    minHeight: 360,
    title: 'Byte Swarm',
    backgroundColor: '#05070e',
    autoHideMenuBar: true,
    fullscreen: forceWindowed ? false : (forceFullscreen || !!s.fullscreen),
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      autoplayPolicy: 'no-user-gesture-required'
    }
  });
  if (s.maximized && !mainWindow.isFullScreen()) mainWindow.maximize();
  mainWindow.once('ready-to-show', () => mainWindow.show());

  // F11 or Alt+Enter: fullscreen. Ctrl+Shift+I: developer tools (local only, for bug reports).
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    const key = input.key;
    if (key === 'F11' || (key === 'Enter' && input.alt)) {
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
      event.preventDefault();
    } else if (key === 'I' && input.control && input.shift) {
      mainWindow.webContents.toggleDevTools();
      event.preventDefault();
    }
  });

  // Keep the screen awake while the game window has focus (gamepad play sends no key presses).
  const releaseWake = () => { if (wakeLock >= 0 && powerSaveBlocker.isStarted(wakeLock)) powerSaveBlocker.stop(wakeLock); wakeLock = -1; };
  mainWindow.on('focus', () => { if (wakeLock < 0) wakeLock = powerSaveBlocker.start('prevent-display-sleep'); });
  mainWindow.on('blur', releaseWake);
  mainWindow.on('close', () => { saveState(mainWindow); releaseWake(); });
  mainWindow.on('closed', () => { mainWindow = null; app.quit(); });

  mainWindow.loadURL(`${ORIGIN}/${START_PAGE}`);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    const ses = session.defaultSession;
    ses.protocol.handle(SCHEME, serve);

    // Offline by design: refuse every network request. The game's optional cloud save
    // also switches itself off on this origin (it needs https), so nothing leaves the machine.
    ses.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*', 'ftp://*/*'] }, (_details, callback) => {
      callback({ cancel: true });
    });

    const allowed = new Set(['fullscreen', 'pointerLock', 'clipboard-sanitized-write']);
    ses.setPermissionRequestHandler((_wc, permission, callback) => callback(allowed.has(permission)));
    ses.setPermissionCheckHandler((_wc, permission) => allowed.has(permission));

    createWindow();
  });

  app.on('window-all-closed', () => app.quit());
}
