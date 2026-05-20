import { app, BrowserWindow, Menu, nativeImage, Tray } from 'electron';
import type { MenuItemConstructorOptions } from 'electron';
import { getConfig, patchConfig } from './config.js';
import { getAutoLaunch, setAutoLaunch } from './autoLaunch.js';
import { getAppIconPath } from './paths.js';
import { addCustomModel, buildPetState, getModelInfoList, selectPetModel } from './models.js';
import { resetWindowPosition } from './window.js';

let tray: Tray | null = null;

export function createPetTray(window: BrowserWindow): Tray {
  tray = new Tray(createTrayImage());
  tray.setToolTip('Mao Desktop Pet');
  refreshTrayMenu(window);

  tray.on('click', () => {
    if (window.isVisible()) {
      window.hide();
    } else {
      window.showInactive();
    }

    refreshTrayMenu(window);
  });

  tray.on('right-click', () => {
    refreshTrayMenu(window);
    tray?.popUpContextMenu(createContextMenu(window));
  });

  return tray;
}

export function showPetContextMenu(window: BrowserWindow): void {
  createContextMenu(window).popup({ window });
}

function refreshTrayMenu(window: BrowserWindow): void {
  tray?.setContextMenu(createContextMenu(window));
}

function createContextMenu(window: BrowserWindow): Menu {
  const config = getConfig();
  const autoLaunch = getAutoLaunch();
  const modelItems: MenuItemConstructorOptions[] = getModelInfoList().map((model) => ({
    label: model.isBuiltin
      ? `${model.name} (\u5185\u7f6e)`
      : model.name,
    type: 'radio',
    checked: config.selectedModelId === model.id,
    click: () => {
      const state = selectPetModel(model.id);
      sendState(window, state);
      refreshTrayMenu(window);
    }
  }));

  return Menu.buildFromTemplate([
    {
      label: window.isVisible() ? '\u9690\u85cf\u684c\u5ba0' : '\u663e\u793a\u684c\u5ba0',
      click: () => {
        if (window.isVisible()) {
          window.hide();
        } else {
          window.showInactive();
        }

        refreshTrayMenu(window);
      }
    },
    {
      label: '\u59cb\u7ec8\u7f6e\u9876',
      type: 'checkbox',
      checked: config.alwaysOnTop,
      click: (item) => {
        window.setAlwaysOnTop(item.checked, 'screen-saver');
        patchConfig({ alwaysOnTop: item.checked });
        sendConfig(window);
        refreshTrayMenu(window);
      }
    },
    {
      label: '\u9f20\u6807\u8ddf\u968f',
      type: 'checkbox',
      checked: config.followPointer,
      click: (item) => {
        patchConfig({ followPointer: item.checked });
        sendConfig(window);
        refreshTrayMenu(window);
      }
    },
    {
      label: '\u8fb9\u7f18\u5438\u9644',
      type: 'checkbox',
      checked: config.edgeSnap,
      click: (item) => {
        patchConfig({ edgeSnap: item.checked });
        sendConfig(window);
        refreshTrayMenu(window);
      }
    },
    {
      label: '\u5f00\u673a\u81ea\u542f',
      type: 'checkbox',
      checked: autoLaunch,
      click: (item) => {
        setAutoLaunch(item.checked);
        patchConfig({ autoLaunch: item.checked });
        sendConfig(window);
        refreshTrayMenu(window);
      }
    },
    { type: 'separator' },
    {
      label: '\u6a21\u578b',
      submenu: [
        ...modelItems,
        { type: 'separator' },
        {
          label: '\u6dfb\u52a0\u81ea\u5b9a\u4e49\u6a21\u578b...',
          click: async () => {
            const state = await addCustomModel(window);

            if (state) {
              sendState(window, state);
              refreshTrayMenu(window);
            }
          }
        }
      ]
    },
    {
      label: '\u52a8\u4f5c',
      submenu: [
        {
          label: '\u666e\u901a\u52a8\u4f5c',
          click: () => {
            window.webContents.send('pet:command', 'motion');
          }
        },
        {
          label: '\u7279\u6b8a\u52a8\u4f5c',
          click: () => {
            window.webContents.send('pet:command', 'special-motion');
          }
        },
        {
          label: '\u968f\u673a\u8868\u60c5',
          click: () => {
            window.webContents.send('pet:command', 'expression');
          }
        }
      ]
    },
    {
      label: '\u91cd\u7f6e\u4f4d\u7f6e',
      click: () => {
        resetWindowPosition(window);
        sendConfig(window);
      }
    },
    { type: 'separator' },
    {
      label: '\u9000\u51fa',
      click: () => {
        app.quit();
      }
    }
  ]);
}

function sendConfig(window: BrowserWindow): void {
  window.webContents.send('pet:config-changed', buildPetState().config);
}

function sendState(window: BrowserWindow, state = buildPetState()): void {
  window.webContents.send('pet:config-changed', state.config);
  window.webContents.send('pet:model-changed', state);
}

function createTrayImage(): Electron.NativeImage {
  const image = nativeImage.createFromPath(getAppIconPath());

  if (image.isEmpty()) {
    return nativeImage.createFromDataURL(
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAG0lEQVR42mP8z8Dwn4ECwESJ5lEDRgYGABk9AhH9XDhEAAAAAElFTkSuQmCC'
    );
  }

  return image;
}
