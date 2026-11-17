# 视频去重助手

基于 Java 17、Swing 和 JavaCV 的桌面程序，用于发现疑似重复视频，由用户人工判断。

## 开发与启动

需要 JDK 17+、Maven 3.9+。源码统一使用 UTF-8。

```shell
mvn clean verify
mvn exec:java
```

默认原生依赖平台为 Windows x86-64。其他平台构建时覆盖，例如 `mvn -Djavacpp.platform=linux-x86_64 clean verify`。
首次构建会下载 FFmpeg 原生库，无需另外安装 ffmpeg.exe。
仅引入 JavaCV 与 FFmpeg 所需依赖，不引入完整的 OpenCV 等原生组件。
`mvn package` 生成普通工程 JAR；Windows 免安装版使用下方脚本制作。

## Windows 免安装版

在 Windows x64 上使用完整的 x64 JDK 17+（包含 jpackage、jlink、javac）及 Maven：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/package-windows.ps1
```

可通过 `-JdkHome` 选择打包 JDK，通过 `-MavenSettings` 指定 Maven 配置文件。使用本机安装的 JDK 制作运行环境；更新打包 JDK
后重新运行即可更新附带 Java。
脚本运行测试、收集运行依赖，使用 jpackage app-image 生成带 Java 的应用目录，并通过包内 Java 验证 FFmpeg 视频读写、SQLite 入库和
Swing 窗口创建。
产物为 `dist/VideoDedup-0.1.0-windows-x64.zip` 和 SHA-256 文件，重复打包会替换该版本 ZIP，工作目录保留在
`target/portable-*`。
用户解压整个 ZIP 后双击 `VideoDedup/VideoDedup.exe`，不需要安装 Java、FFmpeg 或 SQLite；必须保留旁边的 app、runtime 等目录。
数据库仍放在用户目录，免安装版不意味着数据库跟随程序移动。应用未签名，目前仅制作 Windows x64 版本，不生成安装程序。

## macOS 免安装版

需要 macOS 本机图形桌面、Maven，以及包含 `java`、`javac`、`jar`、`jlink`、`jpackage` 的完整 JDK 17+。
Apple Silicon 必须使用 ARM64 JDK 和 `macosx-arm64` 原生依赖；Intel 必须使用 x64 JDK 和
`macosx-x86_64` 原生依赖。脚本检测本机硬件与 JDK 架构，不交叉构建，不生成 Universal 通用版。

```shell
bash scripts/package-macos.sh --jdk-home /Library/Java/JavaVirtualMachines/jdk-17.jdk/Contents/Home
# 可选 Maven settings（例如配置镜像或可写的 localRepository）
bash scripts/package-macos.sh --jdk-home /path/to/jdk/Contents/Home --maven-settings /path/to/settings.xml
```

未指定 JDK 时优先使用 `JAVA_HOME`，否则通过 `java_home -v 17` 查找。
JavaCV/JavaCPP 保持 1.5.14，FFmpeg 保持 8.1.2-1.5.14，不升级依赖；仅切换平台 classifier。
macOS 的 jpackage 要求应用版本首段大于 0，因此包内应用版本将项目主版本加 1：
例如项目 `0.1.0-SNAPSHOT` 对应 `app-version=1.1.0`，项目 `1.0.0` 对应 `2.0.0`。
项目版本和 ZIP 文件名仍保留原值，例如 `VideoDedup-0.1.0-macos-arm64.zip`。
每次使用 `target/portable-macos-*` 下独立的 Maven 编译、运行依赖及验证目录，保留诊断文件。
`portable.build.directory` 默认仍为 `target`，Windows 打包及普通 Maven 构建行为保持不变。

脚本先运行 Maven verify（含项目测试），再收集 runtime 依赖（排除 JUnit 等测试依赖），使用
`jpackage --type app-image` 构建包含 Java 的 `VideoDedup.app`。
模块包含 Swing/AWT、JDBC 所在的 `java.se`、JavaCPP 所需 `jdk.unsupported`、字符集与加密模块；
另包含实际应用窗口检查所需的 `java.instrument`，测试 agent 本身不随应用分发。
Swing 菜单使用 `apple.laf.useScreenMenuBar`，应用名称使用 `apple.awt.application.name`。

验证包含：包内 Java 执行 PortableSmokeCheck（FFmpeg 视频生成与信息读取、SQLite 写入并查询、
大小/名称/时长三条匹配规则）；LaunchServices 实际启动 .app，检查主窗口显示并点击配置按钮检查配置窗口。
所有测试数据库、JavaCPP 缓存和临时文件均使用隔离目录，不访问用户已有数据库。
验证期间清除 JAVA_HOME 和 Java 注入变量，PATH 只包含系统目录；窗口测试仅注入测试 agent 和隔离路径。
通过 `ditto` 保存应用结构、权限和符号链接，解压到带中文和空格的路径后重新运行原生库及真实应用窗口检查。
全部检查通过才发布 ZIP 和 SHA-256 文件：

- Apple Silicon：`dist/VideoDedup-0.1.0-macos-arm64.zip`
- Intel：`dist/VideoDedup-0.1.0-macos-x86_64.zip`
- 校验文件为 ZIP 同名加 `.sha256`，可在 dist 下执行 `shasum -a 256 -c 文件名.zip.sha256`。

ZIP 内含 `VideoDedup.app` 与 `README-macos.txt`。解压后双击 .app，无需安装 Java、FFmpeg 或 SQLite。
数据库仍为 `${user.home}/.video-deduplication/videos.db`。
未提供 Developer ID 证书，不进行正式签名和 Apple 公证；jpackage 可能执行本地 ad-hoc 签名，
这不保证他人下载后直接通过 Gatekeeper。请核对可信来源与校验值，按 macOS 自身安全提示处理，
不要关闭系统安全机制或修改全局安全设置。

本次环境检查：macOS 27.0（26A428）、Apple Silicon arm64、Oracle ARM64 JDK 17.0.18、Maven 3.9.16。
**尚无通过完整应用打包验证的 macOS 版本**：当前执行环境禁止写默认 Maven 仓库，
改为项目内可写仓库后，Maven Central 域名解析失败；本机缓存也缺少目标 macOS ARM64 原生 JAR 和打包插件。
因此本次未生成可分发 ZIP，包内 Java、真实 .app 窗口、中文路径与最终解压启动验证均未执行；
Intel、其他 macOS 版本、异机下载后的 Gatekeeper 行为亦未验证。
补充检查通过了脚本语法、JDK 17 源码编译；直接运行现有 JUnit 共 28 项，27 项通过，
1 项因缺少 FFmpeg 原生库失败。这不替代 Maven verify 或打包验证。

## 当前基础

- Swing 主窗口：目录选择、时长容差、文件名相似度阈值、扩展名编辑、配置校验和结果表格。
- `matching`：文件名归一化和 Levenshtein 相似度比较，返回是否疑似、命中原因、分数及归一化名称；可通过窗口中的“试比较文件名”验证。
- `config`：默认 3 秒容差、常见视频扩展名及大小写无关的扩展名筛选。
- `media`：时长读取接口和 JavaCV 实现，使用微秒精度；未知时长返回空值，读取失败抛出 IOException。
- `ui`：界面通过 Swing 事件线程创建；后续扫描与时长探测必须放在后台线程。

已支持目录递归扫描、逐文件保存、停止扫描、扫描后自动匹配疑似重复及分组展示；文件清理和配置持久化尚未接入。

## 批量疑似重复匹配（已实现）

以下任意条件命中即列入疑似重复，不要求哈希或画面确认：

1. 文件大小精确到字节相同。
2. 主文件名相同、归一化后相同，或归一化名称的字符串相似度达到阈值，不限制文件体积。
3. 时长差绝对值不超过配置容差，默认 3 秒，包含边界；0 表示完全相同。

扫描完成后在后台对本次扫描的全部视频执行匹配，结果位于“疑似重复”页。左侧选择组，右侧显示文件名称、路径、大小、时长及读取状态，下方逐对显示全部命中原因，包括名称相似度、时长差和阈值。
时长未知或读取失败仍参与大小和名称规则；大小未知不参与大小规则，时长未知不按 0
秒比较。同一路径只参与一次，不与自身匹配。不要求同时满足多条规则，也不因编码或扩展名不同排除。
通过直接命中关系的连通分量分组：A 与 B 命中、B 与 C 命中时三者同组，但不据此声称 A 与 C 命中。详情保留每条直接关系，不把整组当成已确认重复。
高码率筛选仅作用于“扫描视频”页，不影响重复匹配范围。扫描和匹配使用开始时的配置快照；调整阈值后需重新扫描。
匹配期间可点击停止扫描取消，显示已检查关系并明确标记未完成；若在目录扫描阶段停止，则不执行匹配。数据库中已保存的视频记录保留。
目前逐对比较，时间复杂度为 O(N²) 次视频对比较，名称编辑距离另有计算开销；大量同名或同时长文件会产生较多候选。匹配结果只保留在本次界面中，不写入数据库，不自动加载历史视频，也不自动删除文件。抽帧/pHash
内容匹配尚未实现。

## 文件名匹配

主界面的“配置…”打开独立配置窗口，集中设置时长容差、文件名相似度阈值、高码率阈值和视频扩展名，也提供配置检查及文件名试比较。
点击“应用”校验并提交；“取消”、关闭窗口或 Escape 放弃本次修改。再次打开显示当前配置。
配置在下次扫描或单文件读取时生效，正在运行的扫描继续使用启动时的配置；当前列表不会因修改阈值立即重算。

阈值暂定默认 85%，可配置为 0–100 的整数，达到阈值（含边界）即列入疑似。
原始主文件名完全相同优先命中；否则比较归一化名称。
归一化采用 Unicode NFKC，统一大小写及全半角，移除标点、空白分隔符，去除独立的副本、copy、常见清晰度与编码标记。
例如 `旅行记录.mp4` 和 `旅行记录_1080p_H264 - 副本.mkv` 归一化后相同。
仅移除完整标记，不移除词语内部字符；暂不处理所有下载站点的命名习惯。

相似度 = `100 × (最长名称字符数 − 编辑距离) / 最长名称字符数`，按 Unicode 码点计数，使用未取整分数判断。
集数、日期和普通编号保留；它们不同仍可命中阈值，由用户复核。短名称也使用相同规则。
0% 会匹配所有非空归一化名称，100% 仅匹配归一化后相同的名称。
归一化后为空时跳过模糊比较，但原始主文件名完全相同仍可命中。
配置目前仅在窗口会话中生效，不自动保存。

## SQLite 本地存储

通过 Xerial SQLite JDBC 接入，无需单独安装数据库。启动时在后台界面创建前初始化，默认路径为
`${user.home}/.video-deduplication/videos.db`。
可用 JVM 系统属性 `videodedup.database` 指定其他数据库文件；初始化失败会显示错误并停止启动。
使用 WAL、5 秒锁等待和短生命周期连接，表结构版本通过 `PRAGMA user_version` 管理，不支持打开比程序更新的数据库版本。

已实现时长缓存：按绝对路径、文件大小、最后修改时间复用微秒精度的时长。文件发生变化时重新探测；探测期间变化则报错且不保存。未知时长与失败不缓存。
窗口单文件读取与目录扫描均通过 SwingWorker 执行，使用时长缓存，并保存视频记录。
缓存读写失败会记录日志并继续实际时长读取。多个任务可各自读取，缓存写入由同一仓库实例串行执行；没有后台常驻数据库线程或连接池。
若文件内容改变但大小和修改时间均保持原样，缓存无法识别，应清理缓存后重读。
数据库版本 2 新增 videos 表，原 video_duration_cache 保留用于复用历史时长。旧缓存不会伪造扫描记录，文件下次扫描时创建
videos 记录。抽帧指纹、扫描历史和人工判断结果尚未实现。

JavaCV 上游文档：<https://github.com/bytedeco/javacv>。

## 疑似高码率筛选

列表上方可勾选“只显示疑似高码率视频”，即时筛选本次扫描结果；取消勾选恢复全部记录。
筛选扫描过程中新增的行同样生效，显示数量以“可见 / 总数”展示；不影响扫描、入库和已保存数量。
“未超过阈值”及“无法判断”的行在勾选时隐藏。筛选不加载历史数据库记录，默认不勾选。

数据库版本 4 增加 `high_bitrate`（1 疑似高码率、0 未超过阈值、NULL 无法判断）、`bitrate_bppf`（bit/像素/帧）、
`bitrate_threshold`（本次采用阈值）、`bitrate_reason`（判断原因），并为标记建立索引。
旧记录初始为空，下次扫描时计算；升级不自动扫描磁盘。调整阈值后重新扫描，已有媒体信息可直接复用并重新判断，不重复解码。

公式为 `视频轨道码率 / (宽度 × 高度 × 帧率)`，超过阈值才标记，等于阈值不标记。默认阈值暂定 0.35，可在界面设置；配置仅在当前窗口会话生效。
例如 640×480、30 fps、8 Mbps 的值约为 0.868，默认会标记；相同分辨率/码率的 120 fps 视频约为 0.217，不会标记。
仅使用视频轨道码率，不以总码率或文件大小估算替代。缺少必要字段则无法判断。
当前仅对 h264、hevc、av1、vp8、vp9、mpeg4 编码启用此经验规则，其他编码（包括 ProRes 等中间格式）不判断。
阈值尚未用实际视频库校准，也未分析画面复杂度、HDR、位深或编码模式。标记仅用于人工筛选压缩候选，不保证存在压缩收益，不自动压缩或删除。

```sql
SELECT path, video_codec, width, height, frame_rate, video_bitrate_bps,
       bitrate_bppf, bitrate_threshold, bitrate_reason
FROM videos
WHERE high_bitrate = 1
ORDER BY bitrate_bppf DESC;
```

### 视频记录（videos）

| 字段                                      | 含义                                          |
|-----------------------------------------|---------------------------------------------|
| id                                      | 稳定记录 ID                                     |
| path                                    | 唯一绝对路径，重复扫描按路径更新                            |
| file_name / normalized_name / extension | 原始名称、归一化名称、扩展名                              |
| size_bytes / modified_time              | 字节数、文件修改时间；无法读取属性时为空                        |
| duration_micros                         | 时长，未知或失败时为空                                 |
| video_codec                             | 视频编码，例如 h264、hevc；界面显示 H.264、H.265 / HEVC   |
| video_bitrate_bps / total_bitrate_bps   | 视频轨道码率、文件总码率，单位 bit/s                       |
| width / height / frame_rate             | 宽度、高度、帧率 fps                                |
| metadata_read                           | 是否经过完整信息探测，用于区分旧的纯时长记录                      |
| duration_status                         | PENDING 待读取、SUCCESS 成功、UNKNOWN 未知、FAILED 失败 |
| error_message                           | 失败原因，成功后清空                                  |
| last_scanned_at                         | 最近扫描时间，UTC ISO-8601                         |

扫描递归处理所配置扩展名的普通文件，不跟随符号链接。每个视频在探测前保存 PENDING，完成后更新状态；单个视频失败保留记录并继续，失败与未知时长下次重新探测。
目录访问失败会显示警告，不代表扫描覆盖了该目录内不可见的文件。数据库写入失败则中止扫描并明确报错，已写入记录保留。
停止扫描会等待当前文件处理结束，不强行中断原生解码；程序意外退出时可能留下 PENDING，下次扫描重新处理。
当前列表展示本次扫描结果，数据库保存各路径的最新状态；不自动删除已经消失的文件记录，也不提供历史列表加载。

### 视频信息读取

数据库版本 3 自动为版本 1、2 数据库添加媒体信息字段，保留现有记录，旧行的新增字段为空。旧时长缓存不阻止补读视频信息。
扫描时一次打开视频，同时读取时长、编码、视频轨道码率、容器总码率、分辨率和帧率。
未知、非正数码率/尺寸、无效帧率均保存 SQL NULL，界面显示空白；不通过文件大小估算码率，也不以总码率替代视频码率。
时长未知但其他信息可用时仍保存其他字段。整体探测失败保留文件信息与错误原因，并清空该记录的旧媒体信息。
已完整探测且时长成功的文件，路径、大小和修改时间不变时复用全部媒体字段；失败或未知时长仍会重试。缓存中的空字段不会自行补全，需文件变化后重新探测。
列表显示视频码率和总码率，单位 bit/s；宽高分列展示，帧率单位 fps。列较多时可横向滚动。
