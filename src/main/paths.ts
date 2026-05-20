import path from 'node:path';
import { app } from 'electron';

export function getRendererEntry(): string {
  const devServerUrl = process.env.VITE_DEV_SERVER_URL;

  if (devServerUrl) {
    return devServerUrl;
  }

  return path.join(app.getAppPath(), 'dist', 'renderer', 'index.html');
}

export function getPreloadPath(): string {
  return path.join(app.getAppPath(), 'dist', 'preload', 'preload.js');
}

export function getModelRootPath(): string {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'mao_pro_zh', 'runtime');
  }

  return path.join(app.getAppPath(), 'mao_pro_zh', 'runtime');
}

export function getAppIconPath(): string {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'app_ico', 'win\u684c\u5ba0.ico');
  }

  return path.join(app.getAppPath(), 'app_ico', 'win\u684c\u5ba0.ico');
}
