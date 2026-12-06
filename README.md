# Read Frog for Mac Safari

这个 fork 将陪读蛙作为 macOS Safari 临时扩展运行。默认通过 Microsoft Translator 翻译网页、选区、输入和已有的视频字幕。模型功能可在设置的 API 服务页面配置自己的密钥或本地模型。设置和词表保存在设备上，可通过文件导入导出。

## 构建

在仓库根目录运行以下命令。Corepack 使用项目固定的 pnpm，pnpm 按锁文件下载 Node。以下设置仅在子 shell 内生效，下载缓存位于项目的 `.local-build`。

```sh
(
  export HOME="$PWD/.local-build"
  export COREPACK_HOME="$HOME/corepack" PNPM_HOME="$HOME/pnpm"
  export XDG_CACHE_HOME="$HOME/cache" XDG_DATA_HOME="$HOME/data"
  mkdir -p "$HOME"
  corepack pnpm install --store-dir "$HOME/store" --frozen-lockfile
  corepack pnpm build
)
```

生产扩展目录为 `.output/safari-mv3`。同一环境里运行 `pnpm dev` 会监视源码并输出到 `.output/safari-mv3-dev`，`pnpm zip` 可生成分发用的 ZIP。

## 在 Mac Safari 中加载

1. 在 Safari 设置的「高级」中启用开发者功能。
2. 在「开发者」中选择「添加临时扩展」。按 ⌘⇧G，输入构建目录的绝对路径。
3. 在测试网页上允许扩展访问网站，然后点击扩展按钮翻译。改动代码后，在 Safari 扩展设置中重新加载。

翻译时，文本会发送到所选服务。使用本地模型时，在 API 服务设置中填写本机端点并选择相应模型。

基于 [Read Frog](https://github.com/mengxi-ream/read-frog)，保留原项目的 [GPLv3 许可证](LICENSE)。
