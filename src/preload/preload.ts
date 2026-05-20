import { contextBridge, ipcRenderer } from 'electron';
import type { PetApi, PetCommand, PetConfig, PetState, RectangleLike } from '../shared/pet.js';

const api: PetApi = {
  getState: () => ipcRenderer.invoke('pet:get-state') as Promise<PetState>,
  setAutoLaunch: (enabled) => ipcRenderer.invoke('pet:set-auto-launch', enabled) as Promise<boolean>,
  setAlwaysOnTop: (enabled) => ipcRenderer.invoke('pet:set-always-on-top', enabled) as Promise<boolean>,
  setEdgeSnap: (enabled) => ipcRenderer.invoke('pet:set-edge-snap', enabled) as Promise<PetConfig>,
  setFollowPointer: (enabled) => ipcRenderer.invoke('pet:set-follow-pointer', enabled) as Promise<PetConfig>,
  selectModel: (id) => ipcRenderer.invoke('pet:select-model', id) as Promise<PetState>,
  addCustomModel: () => ipcRenderer.invoke('pet:add-custom-model') as Promise<PetState | null>,
  showContextMenu: () => ipcRenderer.invoke('pet:show-context-menu') as Promise<void>,
  setBounds: (bounds) => ipcRenderer.invoke('pet:set-bounds', bounds) as Promise<RectangleLike>,
  resetPosition: () => ipcRenderer.invoke('pet:reset-position') as Promise<RectangleLike>,
  snap: () => ipcRenderer.invoke('pet:snap') as Promise<RectangleLike>,
  hide: () => ipcRenderer.invoke('pet:hide') as Promise<void>,
  show: () => ipcRenderer.invoke('pet:show') as Promise<void>,
  quit: () => ipcRenderer.invoke('pet:quit') as Promise<void>,
  onConfigChanged: (listener) => {
    const wrapped = (_event: Electron.IpcRendererEvent, config: PetConfig) => listener(config);
    ipcRenderer.on('pet:config-changed', wrapped);
    return () => ipcRenderer.off('pet:config-changed', wrapped);
  },
  onModelChanged: (listener) => {
    const wrapped = (_event: Electron.IpcRendererEvent, state: PetState) => listener(state);
    ipcRenderer.on('pet:model-changed', wrapped);
    return () => ipcRenderer.off('pet:model-changed', wrapped);
  },
  onCommand: (listener) => {
    const wrapped = (_event: Electron.IpcRendererEvent, command: PetCommand) => listener(command);
    ipcRenderer.on('pet:command', wrapped);
    return () => ipcRenderer.off('pet:command', wrapped);
  }
};

contextBridge.exposeInMainWorld('pet', api);
