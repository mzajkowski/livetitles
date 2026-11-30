// Livetitles overlay — transparent, click-through captions on top of any screen.
// Setup mode: choose screen / size / position, then Lock. The choice is remembered.
const { app, BrowserWindow, screen, ipcMain, Tray, Menu, globalShortcut, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

const DEFAULT_URL = require('./package.json').captionsUrl || '';
const isMac = process.platform === 'darwin';

if (!app.requestSingleInstanceLock()) app.quit();

// ---------- settings ----------
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
let settings = { url: DEFAULT_URL, displayId: null, displayBounds: null, size: 44, pos: 'bottom', lines: 2, locked: false };
function loadSettings() { try { Object.assign(settings, JSON.parse(fs.readFileSync(settingsFile(), 'utf8'))); } catch {} }
function saveSettings() { try { fs.mkdirSync(path.dirname(settingsFile()), { recursive: true }); fs.writeFileSync(settingsFile(), JSON.stringify(settings, null, 2)); } catch {} }

// ---------- displays ----------
function displayList() {
  const primary = screen.getPrimaryDisplay();
  return screen.getAllDisplays().map((d, i) => ({
    id: d.id, n: i + 1, primary: d.id === primary.id,
    label: `Screen ${i + 1} · ${d.size.width}×${d.size.height}${d.id === primary.id ? ' (main)' : ''}`,
  }));
}
// Saved screen: match by id, else by identical bounds (ids can change between sessions on Windows)
function savedDisplay() {
  const all = screen.getAllDisplays();
  const b = settings.displayBounds;
  return all.find(d => d.id === settings.displayId)
      || (b && all.find(d => d.bounds.x === b.x && d.bounds.y === b.y && d.bounds.width === b.width && d.bounds.height === b.height))
      || null;
}
function defaultDisplay() {
  const primary = screen.getPrimaryDisplay();
  return screen.getAllDisplays().find(d => d.id !== primary.id) || primary;
}

// ---------- window ----------
let win, tray, setupMode = false, hidden = false, topTimer;

function createWindow() {
  win = new BrowserWindow({
    show: false, transparent: true, frame: false, hasShadow: false, resizable: false, movable: false,
    skipTaskbar: true, alwaysOnTop: true, fullscreenable: false, backgroundColor: '#00000000',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false },
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  if (isMac) win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.loadFile(path.join(__dirname, 'shell.html'));
  win.webContents.once('did-finish-load', () => {
    const d = savedDisplay();
    if (settings.locked && d) { placeOn(d); lock(); }
    else { placeOn(d || defaultDisplay()); enterSetup(); }
  });
}

function placeOn(display) {
  win.setBounds(display.bounds);
  settings.displayId = display.id; settings.displayBounds = display.bounds;
}

function pushState() { win?.webContents.send('state', { settings, setup: setupMode, displays: displayList(), current: settings.displayId }); }

function enterSetup() {
  setupMode = true; hidden = false;
  win.setIgnoreMouseEvents(false); win.setFocusable(true);
  win.showInactive(); win.focus();
  pushState(); updateTray();
}
function lock() {
  setupMode = false; settings.locked = true; saveSettings();
  win.setIgnoreMouseEvents(true); win.setFocusable(false);
  if (!hidden) win.showInactive();
  pushState(); updateTray();
}
function toggleHidden() {
  hidden = !hidden;
  if (hidden) win.hide(); else { win.showInactive(); }
  updateTray();
}

// Some full-screen slideshows push themselves above other windows; keep re-asserting
function keepOnTop() {
  clearInterval(topTimer);
  topTimer = setInterval(() => {
    if (!win || hidden || !win.isVisible()) return;
    win.setAlwaysOnTop(true, 'screen-saver');
    if (!setupMode) win.moveTop();
  }, 3000);
}

// Screen plugged/unplugged: follow the saved screen; if it's gone, hide instead of covering the laptop screen
function onDisplaysChanged() {
  if (!win) return;
  const d = savedDisplay();
  if (d) { win.setBounds(d.bounds); if (!hidden) win.showInactive(); }
  else if (!setupMode) win.hide();
  pushState();
}

// ---------- tray / menu bar ----------
function trayIcon() {
  const img = nativeImage.createFromPath(path.join(__dirname, 'assets', isMac ? 'trayTemplate.png' : 'tray.png'));
  if (isMac) img.setTemplateImage(true);
  return img;
}
function updateTray() {
  if (!tray) return;
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Livetitles', enabled: false },
    { type: 'separator' },
    { label: setupMode ? 'Lock (finish setup)' : 'Setup / choose screen…', accelerator: 'CommandOrControl+Shift+O', click: () => setupMode ? lock() : enterSetup() },
    { label: hidden ? 'Show captions' : 'Hide captions', accelerator: 'CommandOrControl+Shift+H', click: toggleHidden },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]));
}

// ---------- IPC from the setup panel ----------
ipcMain.handle('get-state', () => ({ settings, setup: setupMode, displays: displayList(), current: settings.displayId }));
ipcMain.handle('choose-display', (_, id) => {
  const d = screen.getAllDisplays().find(x => x.id === id);
  if (d) { placeOn(d); saveSettings(); win.focus(); }
  pushState();
});
ipcMain.handle('set-options', (_, opts) => {
  for (const k of ['url', 'size', 'pos', 'lines']) if (k in opts) settings[k] = opts[k];
  saveSettings(); pushState();
});
ipcMain.handle('lock', () => lock());
ipcMain.handle('quit', () => app.quit());

// ---------- app ----------
app.whenReady().then(() => {
  loadSettings();
  if (isMac) app.dock?.hide();
  createWindow();
  tray = new Tray(trayIcon());
  tray.setToolTip('Livetitles');
  if (!isMac) tray.on('click', () => setupMode ? lock() : enterSetup());
  updateTray();
  globalShortcut.register('CommandOrControl+Shift+O', () => setupMode ? lock() : enterSetup());
  globalShortcut.register('CommandOrControl+Shift+H', toggleHidden);
  screen.on('display-added', onDisplaysChanged);
  screen.on('display-removed', onDisplaysChanged);
  screen.on('display-metrics-changed', onDisplaysChanged);
  keepOnTop();
});
app.on('second-instance', () => enterSetup());
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());
