<p align="center"><img src="assets/brand/app-window-icon.png" width="128" height="128" alt="MeeTrans"></p>

# MeeTrans

MeeTrans 是基于 [Read Frog（陪读蛙）](https://github.com/mengxi-ream/read-frog) 修改的 Safari 版本。**这是非官方版本，与 Read Frog 官方及其开发者无关**，问题请在本仓库反馈，不要发给官方。

它将扩展打包成 macOS app，用个人 Apple ID 免费签名后作为 Safari 扩展使用：不需要开启「允许未签名的扩展」，退出 Safari 后扩展也不会消失。默认通过 Microsoft Translator 翻译网页、选区、输入和已有的视频字幕。模型功能可在设置的 API 服务页面配置自己的密钥或本地模型。设置和词表保存在设备上，可通过文件导入导出。

## 与 Read Frog 的区别

2026 年 12 月起，在 Read Frog 1.65.0 的基础上做了以下修改：

- 只保留 Safari（MV3）版本，删除其他浏览器的构建。
- 删除依赖 Read Frog 服务器的功能：登录和会员、内置 AI 模型、Google Drive 同步、Notebase、AI 字幕、PDF 云端处理、生词功能、使用统计、卸载问卷、在线更新网站规则、侧边栏。
- 保留免费机器翻译、自己的 API 密钥和本地模型、本地词表、设置导入导出。
- 删除 Jalapeno Cloud、IF API、Atlas Cloud、Tensdaq、火山引擎这几个推广或转售的提供商。新安装时 API 提供商只有 DeepSeek 和自定义 Chat Completions。
- 改名为 MeeTrans，换了新图标。代码内部的标识（数据库名、页面元素名等）仍沿用原名，以免已有数据丢失。
- 修复 Safari 打开弹窗时自动聚焦第一个按钮、每次都弹出提示的问题。

完整改动见提交记录。

## 让 AI agent 帮你安装

可以把构建、生成工程、签名、换图标和安装都交给能在终端里执行命令的 AI agent（如 Claude Code、Codex）。你只需要先做两件 agent 做不了的事：

1. 从 App Store 安装 Xcode，打开一次并同意许可协议。
2. 在 Xcode 设置的「Accounts」里登录你的 Apple ID。

然后在你想放代码的文件夹里打开 agent，把下面这段话发给它。已经装过的话，发同一段话就是更新。

```text
请帮我把 MeeTrans 安装（或更新）到这台 Mac 的 Safari 里。
仓库是 https://github.com/2Wren/MeeTrans ，安装说明在它的 README.md 里，请先完整读一遍再动手。

1. 当前目录下已经有这个仓库（git remote 指向 2Wren/MeeTrans）就在里面 git pull 更新；没有就
   git clone https://github.com/2Wren/MeeTrans.git meetrans-src。不要用默认的 MeeTrans 文件夹名，那个名字留给 Xcode 工程。
2. 按 README「构建扩展」一节的命令构建。所有下载和缓存都放在项目的 .local-build 里，不要写到我的用户目录。
3. 仓库旁边还没有 ../MeeTrans 工程的话，按「生成 Xcode 工程」一节生成，并换上仓库里的图标。Bundle identifier 先问我，不要用 com.example。
   生成后直接修改工程设置，不需要打开 Xcode 界面：两个 target 都用自动签名，Team 设为我的个人团队
   （Team ID 是钥匙串里「Apple Development」证书的 OU 字段），扩展的 bundle identifier 必须是 app 的加上 .Extension。
4. 按「安装到 Safari」一节里的命令行方式构建，并把 MeeTrans.app 覆盖安装到 /Applications，然后打开它。
5. 最后告诉我还需要手动做什么。

遇到需要我登录、输入密码或做选择的地方，停下来问我，不要自己猜。
```

agent 完成后，你还需要在 Safari 设置的「扩展」中勾选 MeeTrans，并允许它访问网站。

## 构建扩展

先把仓库 clone 到一个不叫 `MeeTrans` 的文件夹，因为后面生成的 Xcode 工程会放在仓库旁边的 `MeeTrans` 文件夹里：

```sh
git clone https://github.com/2Wren/MeeTrans.git meetrans-src
cd meetrans-src
```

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

只需做一次。在仓库根目录运行，工程会生成在仓库旁边的 `../MeeTrans`：

```sh
xcrun safari-web-extension-converter .output/safari-mv3 \
  --project-location .. --app-name "MeeTrans" \
  --bundle-identifier com.example.meetrans \
  --macos-only --swift --no-prompt
```

把 `com.example.meetrans` 换成你自己的标识。转换器会对 manifest 提示几条针对旧版 Safari 的警告（如 `match_origin_as_fallback`、`world`），可以忽略。工程不复制扩展文件，而是直接引用 `.output/safari-mv3` 里的文件，所以重新构建扩展后不用再生成工程。

转换器用扩展里最大的 128 像素图标放大生成 app 图标，会发虚。换成仓库里准备好的图标：

```sh
rm ../MeeTrans/MeeTrans/Assets.xcassets/AppIcon.appiconset/*.png
cp assets/brand/AppIcon.appiconset/* ../MeeTrans/MeeTrans/Assets.xcassets/AppIcon.appiconset/
cp assets/brand/app-window-icon.png ../MeeTrans/MeeTrans/Resources/Icon.png
```

在 Xcode 中：

1. 在 Xcode 设置的「Accounts」里登录你的 Apple ID。
2. 分别选中「MeeTrans」和「MeeTrans Extension」两个 target，在「Signing & Capabilities」里勾选「Automatically manage signing」，把 Team 设为你的个人团队（Personal Team）。
3. 检查两个 target 的 Bundle Identifier。转换器可能按 app 名改写 app 的标识（例如末尾变成 `MeeTrans`），而扩展的标识仍按你输入的生成，两者前缀不一致会导致签名出错。扩展的标识必须是 app 的标识加上 `.Extension`，例如 app 为 `com.example.meetrans`，扩展为 `com.example.meetrans.Extension`。
4. 可选：在 Xcode 设置的「Locations」里把 Derived Data 设为「Relative」，构建缓存就会放在工程目录里，而不是 `~/Library/Developer/Xcode/DerivedData`。

## 安装到 Safari

1. 在 Xcode 顶部选择「MeeTrans」和「My Mac」，然后选择「Product」→「Build」（⌘B）。
2. 选择「Product」→「Show Build Folder in Finder」，打开 `Products/Debug`，把里面的 `MeeTrans.app` 复制到「应用程序」文件夹。放在「应用程序」里，清理 Xcode 缓存时就不会把它一起删掉。
3. 打开「应用程序」里的 MeeTrans。打开后的窗口里有按钮可以直接跳到 Safari 的扩展设置，之后可以关掉这个窗口。
4. 在 Safari 设置的「扩展」中勾选 MeeTrans，并允许它访问网站。按 ⌘Q 完全退出 Safari 再打开，扩展仍然是启用状态。

也可以不打开 Xcode，在仓库根目录用命令行完成第 1 到 3 步。构建缓存放在工程的 `DerivedData` 文件夹里：

```sh
xcodebuild -project ../MeeTrans/MeeTrans.xcodeproj -scheme MeeTrans \
  -configuration Debug -derivedDataPath ../MeeTrans/DerivedData \
  -allowProvisioningUpdates build
rm -rf /Applications/MeeTrans.app
cp -R ../MeeTrans/DerivedData/Build/Products/Debug/MeeTrans.app /Applications/
open /Applications/MeeTrans.app
```

## 更新

改动代码后：

1. 用上面的命令重新构建扩展。
2. 在 Xcode 中重新构建（⌘B），再把 `Products/Debug` 里新的 `MeeTrans.app` 复制到「应用程序」，覆盖旧的 app。只在 Xcode 里构建、不覆盖，已经安装的 app 不会更新。

如果构建后 `.output/safari-mv3` 里多出了新的顶层文件或文件夹，要把它们拖进 Xcode 工程，并勾选「MeeTrans Extension」target，否则构建时会漏掉。

免费 Apple ID 的开发签名有效期有限。如果扩展某天加载不了，在 Xcode 中重新构建、覆盖安装一次即可。

翻译时，文本会发送到所选服务。使用本地模型时，在 API 服务设置中填写本机端点并选择相应模型。

## 图标

图标的源文件是 `assets/brand` 里的 SVG。改了之后在仓库根目录重新生成各尺寸的 PNG，生成的文件同样放在项目里：

```sh
swiftc -module-cache-path .local-build/swift/module-cache -o .local-build/swift/render-icons scripts/render-icons.swift
.local-build/swift/render-icons .
```

## 友情链接

- [LINUX DO](https://linux.do) - 新的理想型社区

## 许可证

MeeTrans 基于 Read Frog 修改，Read Frog 的版权归原作者所有。本项目沿用原项目的 [GPLv3 许可证](LICENSE)，修改部分同样以 GPLv3 发布。「Read Frog」「陪读蛙」及其图标是原项目的名称和标识，本项目不使用它们作为自己的名称。
