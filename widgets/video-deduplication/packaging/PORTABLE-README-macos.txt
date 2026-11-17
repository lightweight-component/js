视频去重助手 — macOS 免安装版

解压整个 ZIP 后，双击 VideoDedup.app。无需安装 Java、FFmpeg 或 SQLite。
请完整保留 .app 内部结构；可将整个 .app 移动到其他本地目录。
每个 ZIP 仅适用于文件名标明的 CPU 架构，不是 Universal 通用版。
arm64：Apple Silicon；x86_64：Intel。

数据库默认保存在 ~/.video-deduplication/videos.db，移动应用不会移动数据库。
配置目前仅在当前会话生效。疑似重复和高码率标记仅供人工复核，不自动删除或压缩。

本应用没有 Developer ID 正式签名和 Apple 公证；本地 ad-hoc 签名不等同于正式签名。
本机构建启动成功不保证下载后可直接通过 Gatekeeper。
请先核对可信来源与 SHA-256。如系统拦截，可依 macOS 官方的“隐私与安全性”提示审查并允许此应用；
组织管理策略可能禁止运行。不要关闭 Gatekeeper 或修改全局安全设置。
第三方组件许可证位于 JAR 的 META-INF 和 Contents/runtime/Contents/Home/legal。
