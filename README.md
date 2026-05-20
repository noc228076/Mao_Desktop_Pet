# Mao Desktop Pet / Mao 桌宠

## 中文

Mao 桌宠是一个 Windows Live2D 桌面宠物，基于 Electron、TypeScript、PixiJS 和 `pixi-live2d-display` 构建。

### 运行

```bash
npm install
npm run dev
```

如果 `electron` 依赖已经安装，但 Electron 运行时下载失败，可以执行：

```bash
npm run electron:install
```

如果想用接近发布环境的方式本地启动：

```bash
npm run start
```

### 打包

```bash
npm run dist
```

Windows 打包产物会输出到 `release/` 目录。构建脚本已经配置 Electron 和 electron-builder 的 npm 镜像，`npm run dist` 会生成：

- `Mao Desktop Pet-Setup-<version>-x64.exe`
- `Mao Desktop Pet-Portable-<version>-x64.exe`

### 功能

- 透明、无边框、默认置顶的桌宠窗口，并带任务栏图标和托盘图标。
- 加载内置 Live2D Cubism 3/4 模型：`mao_pro_zh/runtime/mao_pro.model3.json`。
- 可通过右键菜单添加外部 `*.model3.json` 模型，并快速切换。
- 点击头部/身体触发表情或动作，双击触发特殊动作。
- 支持拖拽移动、边缘吸附、鼠标跟随、待机动作和位置记忆。
- 右键菜单提供显示/隐藏、模型切换、动作、置顶、鼠标跟随、边缘吸附、开机自启、重置位置和退出。
- 设置由 Electron 保存到当前用户的数据目录。

### 自定义模型

在桌宠上右键打开菜单，选择 `模型 -> 添加自定义模型...`，然后选择 Live2D Cubism 的 `*.model3.json` 入口文件。应用会把模型路径保存到用户配置中，并通过内部 `pet-model://` 协议加载模型资源。

### 模型许可

内置的 `mao_pro_zh` 是 Live2D 示例模型。分发时请保留 `mao_pro_zh/ReadMe.txt`，公开发布前请再次确认 Live2D 示例模型的分发条款。

## English

Mao Desktop Pet is a Windows Live2D desktop pet built with Electron, TypeScript, PixiJS, and `pixi-live2d-display`.

### Run

```bash
npm install
npm run dev
```

If the `electron` package is installed but the Electron runtime binary failed to download, run:

```bash
npm run electron:install
```

For a production-style local run without watch mode:

```bash
npm run start
```

### Build

```bash
npm run dist
```

The packaged Windows artifacts are written to `release/`. The build scripts use npm mirrors for Electron and electron-builder binary downloads. `npm run dist` writes:

- `Mao Desktop Pet-Setup-<version>-x64.exe`
- `Mao Desktop Pet-Portable-<version>-x64.exe`

### Features

- Transparent frameless always-on-top pet window with taskbar and tray icons.
- Loads the bundled Live2D Cubism 3/4 model from `mao_pro_zh/runtime/mao_pro.model3.json`.
- Add external `*.model3.json` models from the right-click menu and switch between them quickly.
- Click the head/body for expressions and motions, and double-click for special motions.
- Supports dragging, edge snapping, mouse-follow focus, idle motions, and position memory.
- Right-click menu for show/hide, model switching, actions, always-on-top, mouse follow, edge snap, auto launch, reset position, and quit.
- Settings are stored by Electron under the current user's app data directory.

### Custom Models

Right-click the pet, choose `Model -> Add custom model...`, and select a Live2D Cubism `*.model3.json` entry file. The app stores the selected model path in the user config and serves model resources through the internal `pet-model://` protocol.

### Model License

The bundled `mao_pro_zh` model is a Live2D sample model. Keep `mao_pro_zh/ReadMe.txt` with the distribution and review the Live2D sample-data license before public redistribution.
