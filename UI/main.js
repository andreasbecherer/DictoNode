const { app, BrowserWindow, globalShortcut, ipcMain, Tray, Menu, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const http = require('http');
const { spawn } = require('child_process');

let mainWindow;
let dashboardWindow;
let tray = null;
let isRecording = false;
let currentRecordingMode = 'hotkey';
let engineProcess = null;

function createDashboard() {
  dashboardWindow = new BrowserWindow({
    width: 650,
    height: 480,
    titleBarStyle: 'hiddenInset',
    vibrancy: 'under-window',
    visualEffectState: 'active',
    backgroundColor: '#00000000',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  dashboardWindow.loadFile('dashboard.html');

  dashboardWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault();
      dashboardWindow.hide();
    }
  });
}

function sendLog(msg, type = 'system') {
  if (dashboardWindow && !dashboardWindow.isDestroyed()) {
    dashboardWindow.webContents.send('log', { msg, type });
  }
}

function updateEngineStatus(status) {
  if (dashboardWindow && !dashboardWindow.isDestroyed()) {
    dashboardWindow.webContents.send('status-update', status);
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 250,
    height: 100,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    type: 'panel',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  mainWindow.setAlwaysOnTop(true, 'screen-saver', 1);

  mainWindow.loadFile('index.html');
  mainWindow.hide(); // Hide initially
}

app.whenReady().then(() => {
  if (app.isPackaged) {
    const enginePath = path.join(process.resourcesPath, 'wispr_engine');
    engineProcess = spawn(enginePath, []);
    engineProcess.stdout.on('data', (data) => console.log(`Engine: ${data}`));
    engineProcess.stderr.on('data', (data) => console.error(`Engine Error: ${data}`));
  }

  if (process.platform === 'darwin' && app.dock) {
    app.dock.hide();
  }
  createWindow();
  createDashboard();

  let iconPath = path.join(__dirname, 'icon.png');
  // fallback if no icon exists
  if (!fs.existsSync(iconPath)) { iconPath = path.join(__dirname, 'iconTemplate.png'); }
  if (fs.existsSync(iconPath)) {
    tray = new Tray(iconPath);
    const contextMenu = Menu.buildFromTemplate([
      { label: 'Show Dashboard', click: () => dashboardWindow.show() },
      { type: 'separator' },
      {
        label: 'Quit DictoNode', click: () => {
          app.isQuitting = true;
          app.quit();
        }
      }
    ]);
    tray.setToolTip('DictoNode Local');
    tray.setContextMenu(contextMenu);
  }

  // Ping python server loop
  setInterval(() => {
    const req = http.request({ hostname: '127.0.0.1', port: 8000, path: '/', method: 'GET' }, (res) => {
      updateEngineStatus('engine-online');
    }).on('error', () => {
      updateEngineStatus('error');
    });
    req.end();
  }, 5000);

  // Register global hotkey
  const hotkey = 'CommandOrControl+Option+R';
  const registered = globalShortcut.register(hotkey, () => {
    if (!isRecording) {
      startRecording('hotkey');
    } else {
      stopRecording();
    }
  });

  if (!registered) {
    console.log('hotkey registration failed');
  } else {
    console.log(`hotkey ${hotkey} registered successfully`);
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  if (engineProcess) {
    engineProcess.kill();
  }
  globalShortcut.unregisterAll();
});

function startRecording(mode = 'hotkey') {
  isRecording = true;
  currentRecordingMode = mode;

  // Ensure window shows on the active display
  const point = screen.getCursorScreenPoint();
  const display = screen.getDisplayNearestPoint(point);
  mainWindow.setPosition(
    Math.floor(display.bounds.x + (display.bounds.width - 250) / 2),
    Math.floor(display.bounds.y + display.bounds.height - 200)
  );

  mainWindow.showInactive(); // Show without stealing keyboard focus
  mainWindow.webContents.send('start-recording');
  sendLog(`${mode === 'hotkey' ? 'Hotkey pressed' : 'UI Button clicked'}. Recording started...`, 'action');
}

function stopRecording() {
  isRecording = false;
  mainWindow.webContents.send('stop-recording');
  sendLog("Audio captured. Sending to Python engine...", 'system');
}

// Handle UI record events
ipcMain.on('ui-start-record', () => {
  if (!isRecording) startRecording('ui');
});
ipcMain.on('ui-stop-record', () => {
  if (isRecording) stopRecording();
});

// Ensure the window has microphone access (macOS might prompt here if not in plist)
app.commandLine.appendSwitch('enable-usermedia-screen-capturing');

// Handle audio save and Python API call
ipcMain.on('audio-recorded', (event, buffer) => {
  mainWindow.webContents.send('set-status', 'Processing...');

  const tempFilePath = path.join(os.tmpdir(), `wispr_${Date.now()}.webm`);
  fs.writeFileSync(tempFilePath, buffer);

  console.log('Saved audio to:', tempFilePath);

  // Send to Python API
  const options = {
    hostname: '127.0.0.1',
    port: 8000,
    path: '/transcribe',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    }
  };

  const req = http.request(options, (res) => {
    let rawData = '';
    res.on('data', (chunk) => { rawData += chunk; });
    res.on('end', () => {
      console.log('Python API Response:', rawData);
      sendLog(currentRecordingMode === 'hotkey' ? "Text auto-injected." : "Text copied to clipboard.", 'success');
      if (dashboardWindow) dashboardWindow.webContents.send('reset-ui-button');
      mainWindow.hide();
      mainWindow.webContents.send('set-status', 'Listening...'); // Reset
    });
  });

  req.on('error', (e) => {
    console.error(`Problem with request: ${e.message}`);
    sendLog(`Engine Error: ${e.message}`, 'error');
    if (dashboardWindow) dashboardWindow.webContents.send('reset-ui-button');
    mainWindow.hide();
  });

  req.write(JSON.stringify({
    filepath: tempFilePath,
    auto_inject: currentRecordingMode === 'hotkey'
  }));
  req.end();
});
