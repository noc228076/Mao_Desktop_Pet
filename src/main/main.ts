import { app, nativeTheme } from 'electron';
import { setAutoLaunch } from './autoLaunch.js';
import { getConfig, patchConfig } from './config.js';
import { registerIpcHandlers } from './ipc.js';
import { registerModelProtocol, registerModelScheme } from './modelProtocol.js';
import { buildPetState } from './models.js';
import { createPetTray } from './tray.js';
import { createPetWindow } from './window.js';

let windowRef: Electron.BrowserWindow | null = null;
let trayRef: Electron.Tray | null = null;
let isQuitting = false;

const hasSingleInstanceLock = app.requestSingleInstanceLock();

if (!hasSingleInstanceLock) {
  app.quit();
} else {
  app.setAppUserModelId('com.mao.desktop-pet');
  nativeTheme.themeSource = 'dark';
  registerModelScheme();

  app.whenReady().then(() => {
    registerModelProtocol();
    bootPet();
  });

  app.on('before-quit', () => {
    isQuitting = true;
  });

  app.on('window-all-closed', () => {
    // Keep the process alive for the tray menu.
  });

  app.on('activate', () => {
    if (!windowRef) {
      bootPet();
    } else {
      windowRef.showInactive();
    }
  });

  app.on('second-instance', () => {
    windowRef?.showInactive();
  });
}

function bootPet(): void {
  const config = getConfig();
  setAutoLaunch(config.autoLaunch);

  windowRef = createPetWindow();
  trayRef = createPetTray(windowRef);
  registerIpcHandlers(windowRef);

  windowRef.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      windowRef?.hide();
    }
  });

  windowRef.webContents.once('did-finish-load', () => {
    windowRef?.webContents.send('pet:config-changed', buildPetState().config);
  });

  windowRef.on('closed', () => {
    windowRef = null;
  });

  patchConfig({ bounds: windowRef.getBounds() });
}

void trayRef;
