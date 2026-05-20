# Mao Desktop Pet

Windows Live2D desktop pet built with Electron, TypeScript, PixiJS, and `pixi-live2d-display`.

## Run

```bash
npm install
npm run dev
```

If `electron` was installed but its runtime binary failed to download, run:

```bash
npm run electron:install
```

For a production-style local run without watch mode:

```bash
npm run start
```

## Build

```bash
npm run dist
```

The packaged Windows artifacts are written to `release/`.

The build scripts use npm mirrors for Electron and electron-builder binary downloads. `npm run dist` writes both:

- `Mao Desktop Pet-Setup-<version>-x64.exe`
- `Mao Desktop Pet-Portable-<version>-x64.exe`

## Features

- Transparent frameless always-on-top pet window with taskbar and tray icon.
- Live2D Cubism 3/4 model loading from `mao_pro_zh/runtime/mao_pro.model3.json`.
- Add external `*.model3.json` files from the right-click menu and switch between models quickly.
- Click head/body for expressions and motions, double-click for special motions.
- Drag to move, edge snapping, mouse-follow focus, idle motion, and position memory.
- Right-click menu for show/hide, model switching, actions, always-on-top, mouse follow, edge snap, auto launch, reset position, and quit.
- Settings stored by Electron under the app user data directory.

## Custom Models

Use the pet right-click menu, then choose `Model -> Add custom model...` and select a Live2D Cubism `*.model3.json` entry file. The app keeps the selected model path in the user config and serves all model resources through the internal `pet-model://` protocol.

## Model License

The bundled `mao_pro_zh` model is a Live2D sample model. Keep `mao_pro_zh/ReadMe.txt` with the distribution and review the Live2D sample-data license before public redistribution.
