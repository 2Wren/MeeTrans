# Read Frog for Mac Safari

这个 fork 将陪读蛙打包成 macOS app，用个人 Apple ID 免费签名后作为 Safari 扩展使用：不需要开启「允许未签名的扩展」，退出 Safari 后扩展也不会消失。默认通过 Microsoft Translator 翻译网页、选区、输入和已有的视频字幕。模型功能可在设置的 API 服务页面配置自己的密钥或本地模型。设置和词表保存在设备上，可通过文件导入导出。

## 让 AI agent 帮你安装

可以把构建、生成工程、签名和安装都交给能在终端里执行命令的 AI agent（如 Claude Code、Codex）。你只需要先做两件 agent 做不了的事：

1. 从 App Store 安装 Xcode，打开一次并同意许可协议。
2. 在 Xcode 设置的「Accounts」里登录你的 Apple ID。

然后在你想放代码的文件夹里打开 agent，把下面这段话发给它。已经装过的话，发同一段话就是更新。

```text
请帮我把 Read Frog for Mac Safari 安装（或更新）到这台 Mac 的 Safari 里。
仓库是 https://github.com/2Wren/read-frog ，安装说明在它的 README.md 里，请先完整读一遍再动手。

1. 当前目录下没有 read-frog 仓库就 clone 下来，有就 git pull 更新。
2. 按 README「构建扩展」一节的命令构建。所有下载和缓存都放在项目的 .local-build 里，不要写到我的用户目录。
3. 仓库旁边还没有 ../Read Frog 工程的话，按「生成 Xcode 工程」一节生成。Bundle identifier 先问我，不要用 com.example。
   生成后直接修改工程设置，不需要打开 Xcode 界面：两个 target 都用自动签名，Team 设为我的个人团队
   （Team ID 是钥匙串里「Apple Development」证书的 OU 字段），扩展的 bundle identifier 必须是 app 的加上 .Extension。
4. 按「安装到 Safari」一节里的命令行方式构建，并把 Read Frog.app 覆盖安装到 /Applications，然后打开它。
5. 最后告诉我还需要手动做什么。

遇到需要我登录、输入密码或做选择的地方，停下来问我，不要自己猜。
```

agent 完成后，你还需要在 Safari 设置的「扩展」中勾选 Read Frog，并允许它访问网站。

## 构建扩展

在仓库根目录运行以下命令。Corepack 使用项目固定的 pnpm，pnpm 按锁文件下载 Node。以下设置仅在子 shell 内生效，下载和缓存都在项目的 `.local-build` 里。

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

扩展文件输出到 `.output/safari-mv3`。Git 钩子（提交和推送前的检查）也使用同样的项目内环境，见 `scripts/hook-env.sh`。

## 生成 Xcode 工程

只需做一次。在仓库根目录运行，工程会生成在仓库旁边的 `../Read Frog`：

```sh
xcrun safari-web-extension-converter .output/safari-mv3 \
  --project-location .. --app-name "Read Frog" \
  --bundle-identifier com.example.read-frog \
  --macos-only --swift --no-prompt
```

把 `com.example.read-frog` 换成你自己的标识。转换器会对 manifest 提示几条针对旧版 Safari 的警告（如 `match_origin_as_fallback`、`world`），可以忽略。工程不复制扩展文件，而是直接引用 `.output/safari-mv3` 里的文件，所以重新构建扩展后不用再生成工程。

在 Xcode 中：

1. 在 Xcode 设置的「Accounts」里登录你的 Apple ID。
2. 分别选中「Read Frog」和「Read Frog Extension」两个 target，在「Signing & Capabilities」里勾选「Automatically manage signing」，把 Team 设为你的个人团队（Personal Team）。
3. 检查两个 target 的 Bundle Identifier。转换器可能把 app 的标识改成别的形式（例如末尾变成 `Read-Frog`），而扩展的标识仍按你输入的生成，两者前缀不一致会导致签名出错。扩展的标识必须是 app 的标识加上 `.Extension`，例如 app 为 `com.example.read-frog`，扩展为 `com.example.read-frog.Extension`。
4. 可选：在 Xcode 设置的「Locations」里把 Derived Data 设为「Relative」，构建缓存就会放在工程目录里，而不是 `~/Library/Developer/Xcode/DerivedData`。

## 安装到 Safari

1. 在 Xcode 顶部选择「Read Frog」和「My Mac」，然后选择「Product」→「Build」（⌘B）。
2. 选择「Product」→「Show Build Folder in Finder」，打开 `Products/Debug`，把里面的 `Read Frog.app` 复制到「应用程序」文件夹。放在「应用程序」里，清理 Xcode 缓存时就不会把它一起删掉。
3. 打开「应用程序」里的 Read Frog。打开后的窗口里有按钮可以直接跳到 Safari 的扩展设置，之后可以关掉这个窗口。
4. 在 Safari 设置的「扩展」中勾选 Read Frog，并允许它访问网站。按 ⌘Q 完全退出 Safari 再打开，扩展仍然是启用状态。

也可以不打开 Xcode，在仓库根目录用命令行完成第 1 到 3 步。构建缓存放在工程的 `DerivedData` 文件夹里：

```sh
xcodebuild -project "../Read Frog/Read Frog.xcodeproj" -scheme "Read Frog" \
  -configuration Debug -derivedDataPath "../Read Frog/DerivedData" \
  -allowProvisioningUpdates build
rm -rf "/Applications/Read Frog.app"
cp -R "../Read Frog/DerivedData/Build/Products/Debug/Read Frog.app" /Applications/
open "/Applications/Read Frog.app"
```

## 更新

改动代码后：

1. 用上面的命令重新构建扩展。
2. 在 Xcode 中重新构建（⌘B），再把 `Products/Debug` 里新的 `Read Frog.app` 复制到「应用程序」，覆盖旧的 app。只在 Xcode 里构建、不覆盖，已经安装的 app 不会更新。

如果构建后 `.output/safari-mv3` 里多出了新的顶层文件或文件夹，要把它们拖进 Xcode 工程，并勾选「Read Frog Extension」target，否则构建时会漏掉。

免费 Apple ID 的开发签名有效期有限。如果扩展某天加载不了，在 Xcode 中重新构建、覆盖安装一次即可。

翻译时，文本会发送到所选服务。使用本地模型时，在 API 服务设置中填写本机端点并选择相应模型。

基于 [Read Frog](https://github.com/mengxi-ream/read-frog)，保留原项目的 [GPLv3 许可证](LICENSE)。
