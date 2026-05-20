import { BrowserWindow, Rectangle, screen } from 'electron';
import { getConfig, patchConfig } from './config.js';
import { getAppIconPath, getPreloadPath, getRendererEntry } from './paths.js';

export const DEFAULT_WIDTH = 360;
export const DEFAULT_HEIGHT = 520;
const SNAP_DISTANCE = 28;

export function createPetWindow(): BrowserWindow {
  const config = getConfig();
  const initialBounds = config.bounds ?? getDefaultBounds();

  const window = new BrowserWindow({
    x: initialBounds.x,
    y: initialBounds.y,
    width: initialBounds.width,
    height: initialBounds.height,
    frame: false,
    transparent: true,
    resizable: false,
    movable: true,
    show: false,
    skipTaskbar: false,
    hasShadow: false,
    alwaysOnTop: config.alwaysOnTop,
    icon: getAppIconPath(),
    backgroundColor: '#00000000',
    webPreferences: {
      preload: getPreloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  window.setMenuBarVisibility(false);
  window.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  window.setAlwaysOnTop(config.alwaysOnTop, 'screen-saver');

  const rendererEntry = getRendererEntry();
  if (rendererEntry.startsWith('http')) {
    void window.loadURL(rendererEntry);
  } else {
    void window.loadFile(rendererEntry);
  }

  window.once('ready-to-show', () => {
    window.showInactive();
  });

  window.on('moved', () => {
    patchConfig({ bounds: window.getBounds() });
  });

  return window;
}

export function getDefaultBounds(): Rectangle {
  const display = screen.getPrimaryDisplay();
  const area = display.workArea;

  return {
    width: DEFAULT_WIDTH,
    height: DEFAULT_HEIGHT,
    x: Math.round(area.x + area.width - DEFAULT_WIDTH - 48),
    y: Math.round(area.y + area.height - DEFAULT_HEIGHT - 24)
  };
}

export function resetWindowPosition(window: BrowserWindow): Rectangle {
  const bounds = getDefaultBounds();
  window.setBounds(bounds);
  patchConfig({ bounds });
  return bounds;
}

export function snapWindowToEdge(window: BrowserWindow): Rectangle {
  const bounds = window.getBounds();
  const display = screen.getDisplayMatching(bounds);
  const area = display.workArea;
  const snapped = { ...bounds };

  const right = area.x + area.width;
  const bottom = area.y + area.height;

  if (Math.abs(bounds.x - area.x) <= SNAP_DISTANCE) {
    snapped.x = area.x;
  }

  if (Math.abs(bounds.y - area.y) <= SNAP_DISTANCE) {
    snapped.y = area.y;
  }

  if (Math.abs(bounds.x + bounds.width - right) <= SNAP_DISTANCE) {
    snapped.x = right - bounds.width;
  }

  if (Math.abs(bounds.y + bounds.height - bottom) <= SNAP_DISTANCE) {
    snapped.y = bottom - bounds.height;
  }

  window.setBounds(snapped);
  patchConfig({ bounds: snapped });
  return snapped;
}

export function setWindowBounds(window: BrowserWindow, bounds: Rectangle): Rectangle {
  window.setBounds(bounds);
  patchConfig({ bounds });
  return window.getBounds();
}
