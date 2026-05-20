import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { BrowserWindow, dialog } from 'electron';
import type { PetConfig, PetModelInfo, PetState, StoredPetModel } from '../shared/pet.js';
import { BUILTIN_MODEL_ID, getConfig, patchConfig } from './config.js';
import { getModelRootPath } from './paths.js';

export const MODEL_SCHEME = 'pet-model';

interface PetModelRecord extends StoredPetModel {
  isBuiltin: boolean;
}

interface Model3Settings {
  Name?: string;
  FileReferences?: {
    Moc?: string;
  };
}

export function getBuiltinModel(): PetModelRecord {
  return {
    id: BUILTIN_MODEL_ID,
    name: 'Mao Pro',
    entryPath: path.join(getModelRootPath(), 'mao_pro.model3.json'),
    isBuiltin: true
  };
}

export function getModelRecords(): PetModelRecord[] {
  const config = getConfig();

  return [
    getBuiltinModel(),
    ...config.customModels.map((model) => ({
      ...model,
      isBuiltin: false
    }))
  ];
}

export function getModelInfoList(): PetModelInfo[] {
  return getModelRecords().map(({ id, name, isBuiltin }) => ({
    id,
    name,
    isBuiltin
  }));
}

export function getModelRecord(modelId: string): PetModelRecord | null {
  return getModelRecords().find((model) => model.id === modelId) ?? null;
}

export function getSelectedModelRecord(): PetModelRecord {
  const config = getConfig();
  const selected = getModelRecord(config.selectedModelId);

  if (selected) {
    return selected;
  }

  patchConfig({ selectedModelId: BUILTIN_MODEL_ID });
  return getBuiltinModel();
}

export function getModelEntryUrl(modelId = getSelectedModelRecord().id): string {
  const model = getModelRecord(modelId) ?? getBuiltinModel();
  const entryName = encodeModelPath(path.basename(model.entryPath));

  return `${MODEL_SCHEME}://${model.id}/${entryName}`;
}

export function buildPetState(): PetState {
  const model = getSelectedModelRecord();

  return {
    config: getPublicConfig(),
    modelUrl: getModelEntryUrl(model.id),
    models: getModelInfoList()
  };
}

export function selectPetModel(modelId: string): PetState {
  const model = getModelRecord(modelId) ?? getBuiltinModel();
  patchConfig({ selectedModelId: model.id });

  return buildPetState();
}

export async function addCustomModel(window: BrowserWindow): Promise<PetState | null> {
  const result = await dialog.showOpenDialog(window, {
    title: '\u9009\u62e9 Live2D \u6a21\u578b',
    buttonLabel: '\u6dfb\u52a0\u6a21\u578b',
    filters: [
      {
        name: 'Live2D model3.json',
        extensions: ['json']
      }
    ],
    properties: ['openFile']
  });

  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }

  const entryPath = path.resolve(result.filePaths[0]);

  try {
    const modelName = await readModelName(entryPath);
    const config = getConfig();
    const existingModel = config.customModels.find(
      (model) => normalizeForCompare(model.entryPath) === normalizeForCompare(entryPath)
    );

    if (existingModel) {
      patchConfig({ selectedModelId: existingModel.id });
      return buildPetState();
    }

    const customModel: StoredPetModel = {
      id: createCustomModelId(entryPath),
      name: modelName,
      entryPath
    };

    patchConfig({
      selectedModelId: customModel.id,
      customModels: [...config.customModels, customModel]
    });

    return buildPetState();
  } catch (error) {
    dialog.showErrorBox(
      '\u6a21\u578b\u6dfb\u52a0\u5931\u8d25',
      error instanceof Error
        ? error.message
        : '\u8bf7\u9009\u62e9\u6709\u6548\u7684 Live2D Cubism 3/4 model3.json \u6587\u4ef6\u3002'
    );
    return null;
  }
}

function getPublicConfig(): PetConfig {
  const config = getConfig();

  return {
    bounds: config.bounds,
    alwaysOnTop: config.alwaysOnTop,
    autoLaunch: config.autoLaunch,
    edgeSnap: config.edgeSnap,
    followPointer: config.followPointer,
    selectedModelId: config.selectedModelId
  };
}

function encodeModelPath(modelPath: string): string {
  return modelPath.split(/[\\/]/).map(encodeURIComponent).join('/');
}

function createCustomModelId(entryPath: string): string {
  const hash = crypto.createHash('sha1').update(normalizeForCompare(entryPath)).digest('hex').slice(0, 12);
  return `custom-${hash}`;
}

function normalizeForCompare(filePath: string): string {
  return path.resolve(filePath).toLowerCase();
}

async function readModelName(entryPath: string): Promise<string> {
  if (!path.basename(entryPath).endsWith('.model3.json')) {
    throw new Error(
      '\u8bf7\u9009\u62e9\u540e\u7f00\u4e3a .model3.json \u7684 Live2D \u6a21\u578b\u5165\u53e3\u6587\u4ef6\u3002'
    );
  }

  const raw = await fs.readFile(entryPath, 'utf8');
  const settings = JSON.parse(raw) as Model3Settings;

  if (!settings.FileReferences?.Moc) {
    throw new Error(
      '\u8fd9\u4e2a\u6587\u4ef6\u7f3a\u5c11 FileReferences.Moc\uff0c\u65e0\u6cd5\u4f5c\u4e3a Cubism 3/4 \u6a21\u578b\u52a0\u8f7d\u3002'
    );
  }

  const fileName = path.basename(entryPath).replace(/\.model3\.json$/i, '');
  return settings.Name?.trim() || fileName || path.basename(path.dirname(entryPath));
}
