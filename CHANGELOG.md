# MeeTrans 更新记录

MeeTrans 是基于 [Read Frog（陪读蛙）](https://github.com/mengxi-ream/read-frog) 修改的非官方 Safari 版本。Read Frog 自身的更新记录见[上游仓库](https://github.com/mengxi-ream/read-frog/blob/main/CHANGELOG.md)。

## 1.0.0（2026-12-07）

首个版本。基于 Read Frog 1.65.0，以及截至 2026-12-06 上游尚未发布的改动（如输入框翻译自定义快捷键、哔哩哔哩评论区翻译）。

### 变化

- 只构建 Safari（MV3）版本，打包成用个人 Apple ID 签名的 macOS app，不需要开启「允许未签名的扩展」。
- 删除依赖 Read Frog 服务器的功能：登录和会员、内置 AI 模型、Google Drive 同步、Notebase、AI 字幕、PDF 云端处理、生词功能、使用统计、卸载问卷、在线更新网站规则、侧边栏。
- 保留免费机器翻译、自己的 API 密钥和本地模型、本地词表、设置导入导出。原来使用已删除提供商的设置会自动迁移。
- 删除 Jalapeno Cloud、IF API、Atlas Cloud、Tensdaq、火山引擎（Volcengine）这几个提供商和它们的推广角标。已有配置里的这些提供商会被移除，用到它们的功能自动改用剩下的提供商。
- 新安装时，API 提供商列表里只有 DeepSeek 和自定义 Chat Completions，AI 功能默认使用 DeepSeek。
- 改名为 MeeTrans，换用新图标，版本号从 1.0.0 重新开始。
- 发给 OpenRouter 和 Jalapeno 的应用署名改为 MeeTrans。

### 修复

- Safari 打开弹窗时会自动聚焦第一个按钮，导致每次都显示焦点框和提示。
