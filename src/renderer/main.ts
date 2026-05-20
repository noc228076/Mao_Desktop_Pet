import './styles/main.css';
import * as PIXI from 'pixi.js';
import { Live2DModel, MotionPreloadStrategy, MotionPriority } from 'pixi-live2d-display/cubism4';
import type { InteractionEvent } from 'pixi.js';
import type { PetCommand, PetConfig, RectangleLike } from '../shared/pet';

declare global {
  interface Window {
    PIXI: typeof PIXI;
  }
}

const canvas = document.querySelector<HTMLCanvasElement>('#pet-canvas');
const loading = document.querySelector<HTMLDivElement>('#loading');
const speech = document.querySelector<HTMLDivElement>('#speech');

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Pet canvas is missing.');
}

if (!(loading instanceof HTMLDivElement) || !(speech instanceof HTMLDivElement)) {
  throw new Error('Renderer DOM is incomplete.');
}

const petCanvas = canvas;
const loadingEl = loading;
const speechEl = speech;

window.PIXI = PIXI;

const app = new PIXI.Application({
  view: petCanvas,
  autoStart: true,
  backgroundAlpha: 0,
  antialias: true,
  resolution: window.devicePixelRatio || 1,
  autoDensity: true,
  resizeTo: window
});

const normalMotionIndexes = [0, 1, 2];
const specialMotionIndexes = [3, 4, 5];
const greetings = [
  '\u6211\u5728\u8fd9\u91cc\u3002',
  '\u4eca\u5929\u4e5f\u8bf7\u591a\u6307\u6559\u3002',
  '\u53f3\u952e\u53ef\u4ee5\u6253\u5f00\u83dc\u5355\u3002'
];

let model: Live2DModel | null = null;
let config: PetConfig | null = null;
let currentBounds: RectangleLike | null = null;
let dragging = false;
let didDrag = false;
let dragStartScreen = { x: 0, y: 0 };
let dragStartBounds: RectangleLike | null = null;
let lastPointerMoveAt = Date.now();
let lastInteractionAt = Date.now();
let speechTimer = 0;
let clickTimer = 0;
let activeModelUrl = '';
let modelLoadToken = 0;

void boot();

async function boot(): Promise<void> {
  bindWindowEvents();

  window.pet.onConfigChanged((nextConfig) => {
    config = nextConfig;
    currentBounds = nextConfig.bounds ?? currentBounds;
  });

  window.pet.onModelChanged((state) => {
    config = state.config;
    currentBounds = state.config.bounds ?? currentBounds;
    void loadModel(state.modelUrl);
  });

  window.pet.onCommand((command) => {
    void handleCommand(command);
  });

  try {
    const state = await window.pet.getState();
    config = state.config;
    currentBounds = state.config.bounds ?? null;
    await loadModel(state.modelUrl);
    showSpeech(randomItem(greetings));
  } catch (error) {
    console.error(error);
    loadingEl.textContent = 'Live2D load failed';
    showSpeech('\u6a21\u578b\u52a0\u8f7d\u5931\u8d25\uff0c\u8bf7\u68c0\u67e5\u8d44\u6e90\u548c Cubism Core\u3002', 6000);
  }
}

async function loadModel(modelUrl: string): Promise<void> {
  if (modelUrl === activeModelUrl && model) {
    return;
  }

  const loadToken = ++modelLoadToken;
  const previousModelUrl = activeModelUrl;
  activeModelUrl = modelUrl;
  loadingEl.textContent = 'Loading';
  loadingEl.classList.remove('hidden');

  try {
    const nextModel = await Live2DModel.from(modelUrl, {
      autoInteract: false,
      autoUpdate: true,
      motionPreload: MotionPreloadStrategy.IDLE,
      idleMotionGroup: 'Idle'
    });

    if (loadToken !== modelLoadToken) {
      nextModel.destroy({ children: true, texture: true, baseTexture: true });
      return;
    }

    clearCurrentModel();
    nextModel.interactive = true;
    nextModel.buttonMode = true;
    model = nextModel;
    app.stage.addChild(nextModel);
    fitModel();
    attachModelEvents(nextModel);
    loadingEl.classList.add('hidden');
    void playIdle();
  } catch (error) {
    if (loadToken !== modelLoadToken) {
      return;
    }

    activeModelUrl = model ? previousModelUrl : '';
    console.error(error);
    loadingEl.textContent = 'Live2D load failed';
    showSpeech('\u6a21\u578b\u52a0\u8f7d\u5931\u8d25\uff0c\u8bf7\u68c0\u67e5\u6a21\u578b\u6587\u4ef6\u3002', 6000);
  }
}

function clearCurrentModel(): void {
  if (!model) {
    return;
  }

  model.removeAllListeners();
  app.stage.removeChild(model);
  model.destroy({ children: true, texture: true, baseTexture: true });
  model = null;
}

function attachModelEvents(liveModel: Live2DModel): void {
  liveModel.on('pointerdown', (event: InteractionEvent) => {
    if (event.data.button !== 0) {
      return;
    }

    dragging = true;
    didDrag = false;
    lastInteractionAt = Date.now();
    dragStartScreen = getScreenPoint(event);
    dragStartBounds = currentBounds;
  });

  liveModel.on('pointermove', (event: InteractionEvent) => {
    lastPointerMoveAt = Date.now();
    lastInteractionAt = Date.now();

    if (config?.followPointer) {
      const local = event.data.global;
      liveModel.focus(local.x, local.y);
    }

    if (dragging && dragStartBounds) {
      const screenPoint = getScreenPoint(event);
      const nextBounds = {
        ...dragStartBounds,
        x: dragStartBounds.x + screenPoint.x - dragStartScreen.x,
        y: dragStartBounds.y + screenPoint.y - dragStartScreen.y
      };
      didDrag = true;
      currentBounds = nextBounds;
      void window.pet.setBounds(nextBounds);
    }
  });

  liveModel.on('pointerup', (event: InteractionEvent) => {
    finishDrag();

    if (!didDrag) {
      queueTap(event.data.global.x, event.data.global.y);
    }
  });

  liveModel.on('pointerupoutside', () => {
    finishDrag();
  });
}

function bindWindowEvents(): void {
  window.addEventListener('resize', fitModel);

  window.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    void window.pet.showContextMenu();
  });

  window.addEventListener('mousemove', (event) => {
    lastPointerMoveAt = Date.now();
    lastInteractionAt = Date.now();

    if (config?.followPointer && model) {
      model.focus(event.clientX, event.clientY);
    }
  });

  petCanvas.addEventListener('dblclick', () => {
    window.clearTimeout(clickTimer);
    lastInteractionAt = Date.now();
    void playSpecialMotion();
  });

  window.setInterval(() => {
    const idleMs = Date.now() - lastInteractionAt;

    if (idleMs > 18000) {
      lastInteractionAt = Date.now();
      void playIdle();
    }

    if (config?.followPointer && model && Date.now() - lastPointerMoveAt > 4000) {
      model.focus(window.innerWidth / 2, window.innerHeight / 2);
    }
  }, 2000);
}

function fitModel(): void {
  if (!model) {
    return;
  }

  const width = window.innerWidth;
  const height = window.innerHeight;
  const naturalWidth = model.internalModel?.width || model.width;
  const naturalHeight = model.internalModel?.height || model.height;
  const scale = Math.min(width / naturalWidth, height / naturalHeight) * 0.94;

  model.scale.set(scale);
  model.anchor.set(0.5, 0.5);
  model.position.set(width / 2, height * 0.56);
}

function finishDrag(): void {
  if (!dragging) {
    return;
  }

  dragging = false;
  dragStartBounds = null;

  if (config?.edgeSnap) {
    void window.pet.snap().then((bounds) => {
      currentBounds = bounds;
    });
  }
}

function queueTap(x: number, y: number): void {
  if (!model) {
    return;
  }

  window.clearTimeout(clickTimer);
  clickTimer = window.setTimeout(() => {
    handleTap(x, y);
  }, 190);
}

function handleTap(x: number, y: number): void {
  if (!model) {
    return;
  }

  lastInteractionAt = Date.now();

  const hitAreas = model.hitTest(x, y);
  const hitHead = hitAreas.includes('Head') || hitAreas.includes('HitAreaHead') || hitAreas.includes('');
  const hitBody = hitAreas.includes('Body') || hitAreas.includes('HitAreaBody');

  if (hitHead) {
    void model.expression();
    showSpeech('\u55ef\uff1f');
    return;
  }

  if (hitBody || hitAreas.length > 0) {
    void playNormalMotion();
    showSpeech('\u6536\u5230\u3002');
    return;
  }

  void model.expression();
}

async function handleCommand(command: PetCommand): Promise<void> {
  switch (command) {
    case 'motion':
      await playNormalMotion();
      return;
    case 'special-motion':
      await playSpecialMotion();
      return;
    case 'expression':
      await model?.expression();
      showSpeech('\u6362\u4e2a\u8868\u60c5\u3002');
      return;
    default:
      return;
  }
}

async function playIdle(): Promise<void> {
  if (!model) {
    return;
  }

  try {
    await model.motion('Idle', 0, MotionPriority.IDLE);
  } catch {
    await model.motion('', undefined, MotionPriority.IDLE);
  }
}

async function playNormalMotion(): Promise<void> {
  if (!model) {
    return;
  }

  try {
    await model.motion('', randomItem(normalMotionIndexes), MotionPriority.NORMAL);
  } catch {
    await model.motion('', undefined, MotionPriority.NORMAL);
  }
}

async function playSpecialMotion(): Promise<void> {
  if (!model) {
    return;
  }

  showSpeech('\u770b\u597d\u4e86\u3002');

  try {
    await model.motion('', randomItem(specialMotionIndexes), MotionPriority.FORCE);
  } catch {
    await model.motion('', undefined, MotionPriority.FORCE);
  }
}

function showSpeech(message: string, duration = 2200): void {
  window.clearTimeout(speechTimer);
  speechEl.textContent = message;
  speechEl.classList.add('visible');
  speechTimer = window.setTimeout(() => {
    speechEl.classList.remove('visible');
  }, duration);
}

function randomItem<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function getScreenPoint(event: InteractionEvent): { x: number; y: number } {
  const originalEvent = event.data.originalEvent;

  if ('screenX' in originalEvent && 'screenY' in originalEvent) {
    return {
      x: originalEvent.screenX,
      y: originalEvent.screenY
    };
  }

  const touch = originalEvent.changedTouches?.[0] ?? originalEvent.touches?.[0];
  return {
    x: touch?.screenX ?? 0,
    y: touch?.screenY ?? 0
  };
}
