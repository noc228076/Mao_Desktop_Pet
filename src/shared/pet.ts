export interface RectangleLike {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PetConfig {
  bounds?: RectangleLike;
  alwaysOnTop: boolean;
  autoLaunch: boolean;
  edgeSnap: boolean;
  followPointer: boolean;
  selectedModelId: string;
}

export interface StoredPetModel {
  id: string;
  name: string;
  entryPath: string;
}

export interface StoredPetConfig extends PetConfig {
  customModels: StoredPetModel[];
}

export interface PetModelInfo {
  id: string;
  name: string;
  isBuiltin: boolean;
}

export interface PetState {
  config: PetConfig;
  modelUrl: string;
  models: PetModelInfo[];
}

export type PetCommand = 'motion' | 'special-motion' | 'expression';

export interface PetApi {
  getState: () => Promise<PetState>;
  setAutoLaunch: (enabled: boolean) => Promise<boolean>;
  setAlwaysOnTop: (enabled: boolean) => Promise<boolean>;
  setEdgeSnap: (enabled: boolean) => Promise<PetConfig>;
  setFollowPointer: (enabled: boolean) => Promise<PetConfig>;
  selectModel: (id: string) => Promise<PetState>;
  addCustomModel: () => Promise<PetState | null>;
  showContextMenu: () => Promise<void>;
  setBounds: (bounds: RectangleLike) => Promise<RectangleLike>;
  resetPosition: () => Promise<RectangleLike>;
  snap: () => Promise<RectangleLike>;
  hide: () => Promise<void>;
  show: () => Promise<void>;
  quit: () => Promise<void>;
  onConfigChanged: (listener: (config: PetConfig) => void) => () => void;
  onModelChanged: (listener: (state: PetState) => void) => () => void;
  onCommand: (listener: (command: PetCommand) => void) => () => void;
}
