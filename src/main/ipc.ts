import { app, BrowserWindow, ipcMain } from 'electron';
import type { PetCommand, RectangleLike } from '../shared/pet.js';
import { getConfig, patchConfig } from './config.js';
import { setAutoLaunch } from './autoLaunch.js';
import { addCustomModel, buildPetState, selectPetModel } from './models.js';
import { showPetContextMenu } from './tray.js';
import { resetWindowPosition, setWindowBounds, snapWindowToEdge } from './window.js';

export function registerIpcHandlers(window: BrowserWindow): void {
  ipcMain.handle('pet:get-state', () => {
    return buildPetState();
  });

  ipcMain.handle('pet:set-auto-launch', (_event, enabled: boolean) => {
    setAutoLaunch(enabled);
    patchConfig({ autoLaunch: enabled });
    window.webContents.send('pet:config-changed', buildPetState().config);
    return enabled;
  });

  ipcMain.handle('pet:set-always-on-top', (_event, enabled: boolean) => {
    window.setAlwaysOnTop(enabled, 'screen-saver');
    patchConfig({ alwaysOnTop: enabled });
    window.webContents.send('pet:config-changed', buildPetState().config);
    return enabled;
  });

  ipcMain.handle('pet:set-edge-snap', (_event, enabled: boolean) => {
    patchConfig({ edgeSnap: enabled });
    const config = buildPetState().config;
    window.webContents.send('pet:config-changed', config);
    return config;
  });

  ipcMain.handle('pet:set-follow-pointer', (_event, enabled: boolean) => {
    patchConfig({ followPointer: enabled });
    const config = buildPetState().config;
    window.webContents.send('pet:config-changed', config);
    return config;
  });

  ipcMain.handle('pet:select-model', (_event, modelId: string) => {
    const state = selectPetModel(modelId);
    window.webContents.send('pet:config-changed', state.config);
    window.webContents.send('pet:model-changed', state);
    return state;
  });

  ipcMain.handle('pet:add-custom-model', async () => {
    const state = await addCustomModel(window);

    if (state) {
      window.webContents.send('pet:config-changed', state.config);
      window.webContents.send('pet:model-changed', state);
    }

    return state;
  });

  ipcMain.handle('pet:show-context-menu', () => {
    showPetContextMenu(window);
  });

  ipcMain.handle('pet:set-bounds', (_event, bounds: RectangleLike) => {
    return setWindowBounds(window, bounds);
  });

  ipcMain.handle('pet:reset-position', () => {
    return resetWindowPosition(window);
  });

  ipcMain.handle('pet:snap', () => {
    return snapWindowToEdge(window);
  });

  ipcMain.handle('pet:hide', () => {
    window.hide();
  });

  ipcMain.handle('pet:show', () => {
    window.showInactive();
  });

  ipcMain.handle('pet:quit', () => {
    app.quit();
  });
}

export function sendPetCommand(window: BrowserWindow, command: PetCommand): void {
  window.webContents.send('pet:command', command);
}
