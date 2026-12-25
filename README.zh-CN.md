<p align="center">
  <img src="src/logo.png" alt="unbagrnd 标志" width="128" height="128" />
</p>

<h1 align="center" id="unbagrnd">unbagrnd</h1>

<p align="center">
  <a href="README.md">English</a> · <strong>简体中文</strong>
</p>

<p align="center">
  <a href="../../releases"><img src="https://img.shields.io/github/v/release/zidniryi/unbagrnd?label=latest&style=flat-square&color=blue" alt="最新版本" /></a>
  <a href="../../releases"><img src="https://img.shields.io/github/downloads/zidniryi/unbagrnd/total.svg?label=downloads&style=flat-square&color=brightgreen" alt="下载总量" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/zidniryi/unbagrnd?style=flat-square&color=lightgrey" alt="许可证" /></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/macOS-000000?style=flat-square&logo=apple&logoColor=white" alt="macOS" />
  <img src="https://img.shields.io/badge/Windows-0078D6?style=flat-square&logo=windows&logoColor=white" alt="Windows" />
  <img src="https://img.shields.io/badge/Linux-FCC624?style=flat-square&logo=linux&logoColor=black" alt="Linux" />
  <img src="https://img.shields.io/badge/Android-3DDC84?style=flat-square&logo=android&logoColor=white" alt="Android" />
</p>

一款小巧的桌面应用，用 AI 去除图片背景——完全在你的设备上运行。没有云端 API，
无需账号；完成一次性的初始设置后，去除背景无需联网。

- **端侧 AI。** 背景去除由真正的神经网络（ONNX Runtime）在你的电脑上本地推理完成。
  任何图片、文件名或元数据都不会发送到任何地方。
- **完全免费、开源。** MIT 许可证，基于免费开源的技术栈构建——无需 API 密钥，
  没有付费版本，没有使用限制。
- **自选 AI 模型。** 在设置中从多个抠图模型里挑选，在速度与精度之间权衡。
  每个模型首次使用时下载一次（默认模型约 43 MB 起），之后缓存在本地。
- **离线处理。** 图片绝不会上传。除一次性的模型下载外，桌面版还会向 GitHub 查询是否有新版本。
- **仅 Android 版含广告。** Android 版显示 AdMob 广告，并通过 Google Play 提示更新；
  详见[隐私政策](docs/playstore/privacy-policy.md)。
- **单张与批量。** 在同一窗口处理单张图片或整个文件夹。批量处理可为所有图片应用
  同一背景色或渐变、投影和输出尺寸，按模板命名输出文件（`{name}`、`{index}`），
  支持中途取消、仅重试失败的文件，以及导出为 ZIP。
- **手动精修。** 用画笔擦除或恢复抠图的局部，支持撤销/重做——专治模型“差一点”的地方。
- **边缘调整。** 对抠图轮廓进行偏移（收缩/扩展）、平滑或羽化，实时预览——适合头发和毛发。
- **AI 放大（2× / 4×）。** 用 Real-ESRGAN（`realesr-general-x4v3`）放大抠图结果或原始照片。
  模型不到 5 MB，已内置于应用，无需下载即可离线使用。输出上限：Android 2500 万像素，
  桌面端 8000 万像素，适合小图或低分辨率照片。
- **导出蒙版。** 将抠图的 Alpha 通道保存为黑白蒙版，可在设计工具中用作图层蒙版。
- **粘贴与复制。** 按 ⌘V / Ctrl+V（或点击“粘贴图片”）直接处理剪贴板中的截图或复制的图片，
  并可将抠图结果或编辑后的成品复制回剪贴板，保留透明度。仅限桌面端；Android 上可长按粘贴。
- **编辑背景。** 填充纯色或线性渐变（预设或自定义颜色与角度），并可添加端侧计算的投影，
  不使用 AI，也不联网。
- **裁剪与尺寸预设。** 按可调边距裁剪到主体，或适配固定输出尺寸：电商正方形图
  （1000×1000、2000×2000）、证件照（2×3、3×4、4×6 厘米，300 dpi，带红底和蓝底）、
  Instagram 帖子/竖图、9:16 快拍，以及 512×512 的 WhatsApp 贴纸。单张和批量均可用。
- **前后对比。** 将结果与原图并排查看，或在同一张图上拖动分隔线对比。
- **导出为 PNG、WebP 或 SVG。** 在设置中选择输出格式。
- **中英文界面。** 支持 English 和简体中文，可在“设置 → 语言”中切换。
- **跨平台。** 支持 macOS、Windows、Linux 和 Android。

## 截图

<p align="center">
  <img src="docs/screenshot-landing.png" alt="unbagrnd 主窗口" width="49%" />
  <img src="docs/screenshot-single.png" alt="unbagrnd 单张处理结果" width="49%" />
</p>
<p align="center">
  <img src="docs/screenshot-refine.png" alt="unbagrnd 精修编辑器" width="49%" />
  <img src="docs/screenshot-background.png" alt="unbagrnd 背景编辑器" width="49%" />
</p>
<p align="center">
  <img src="docs/screenshot-batch.png" alt="unbagrnd 批量处理结果" width="49%" />
  <img src="docs/screenshot-settings.png" alt="unbagrnd 设置" width="49%" />
</p>
<p align="center">
  <img src="docs/screenshot-batch-options.png" alt="unbagrnd 批量选项：为所有图片设置背景、投影和文件名模板" width="49%" />
  <img src="docs/screenshot-batch-results.png" alt="unbagrnd 批量结果与 ZIP 导出" width="49%" />
</p>
<p align="center">
  <img src="docs/screenshot-edge.png" alt="unbagrnd 边缘调整：偏移、平滑和羽化" width="49%" />
  <img src="docs/screenshot-mask.png" alt="unbagrnd Alpha 蒙版导出" width="49%" />
</p>
<p align="center">
  <img src="docs/screenshot-android-home.png" alt="Android 版 unbagrnd" width="49%" />
  <img src="docs/screenshot-android-picker.png" alt="unbagrnd 的 Android 原生照片选择器" width="49%" />
</p>

## 视频

<p align="center">
  <a href="https://www.youtube.com/watch?v=Orb9cPrRR3U">
    <img src="https://img.youtube.com/vi/Orb9cPrRR3U/maxresdefault.jpg" alt="unbagrnd 宣传视频" width="49%" />
  </a>
  <a href="https://www.youtube.com/watch?v=22xLWuk1i_M">
    <img src="https://img.youtube.com/vi/22xLWuk1i_M/maxresdefault.jpg" alt="unbagrnd 演示视频" width="49%" />
  </a>
</p>
<p align="center">
  <a href="https://www.youtube.com/watch?v=Orb9cPrRR3U">宣传片</a> ·
  <a href="https://www.youtube.com/watch?v=22xLWuk1i_M">演示</a>
</p>

<h2 id="how-it-works">工作原理</h2>

unbagrnd 通过 ONNX Runtime 的 Rust 绑定 [`ort`](https://ort.pyke.io/)，以 ONNX 模型形式运行
[IS-Net “general use”](https://github.com/danielgatis/rembg)（Apache-2.0，出自 Qin 等人的论文
*“Highly Accurate Dichotomous Image Segmentation”*，ECCV 2022）。流行的 Python 工具 `rembg`
使用的也是这一模型家族。整个流程——解码、缩放、归一化、运行模型、将预测的遮罩转为 Alpha
通道、重新编码为 PNG——都在 Rust 后端完成；前端从不访问网络。

## 安装

在 [Releases](../../releases) 页面下载适合你平台的安装包：

- **macOS：** `.dmg`（仅限 Apple 芯片——本应用依赖的端侧机器学习运行时已不再为
  Intel Mac 提供预编译二进制）
- **Windows：** `.msi` / `.exe`
- **Linux：** `.AppImage` / `.deb` / `.rpm`（Arch 用户见下文 [Arch Linux](#arch-linux-aur)）
- **Android：** `.apk` / `.aab`——已用发布密钥签名，和其他应用一样可直接安装和覆盖升级
  （自行构建请见下文 [Android](#android)）

首次启动或首次去除背景时，unbagrnd 会下载模型（约 170 MB）并显示进度条。
这只发生一次——之后每次运行都完全离线。

<h3 id="arch-linux-aur">Arch Linux (AUR)</h3>

[`packaging/aur/`](packaging/aur) 中有两个 PKGBUILD：

- **`unbagrnd-bin`**：重新打包发布版中预编译的 `.deb`（快速，无需编译）
- **`unbagrnd`**：从打了标签的源码构建（需要 `cargo`、`nodejs`、`npm`；构建过程会下载
  ONNX Runtime，因此需要联网）

```sh
git clone https://github.com/zidniryi/unbagrnd.git
cd unbagrnd/packaging/aur/unbagrnd-bin   # 或 packaging/aur/unbagrnd
makepkg -si
```

### macOS：“unbagrnd 已损坏，无法打开”

此构建未经代码签名和公证（这需要付费的 Apple 开发者账号），因此下载后会被 Gatekeeper
隔离并显示该提示——应用本身并没有损坏。将它移到“应用程序”后，清除一次隔离标记即可：

```sh
xattr -cr /Applications/unbagrnd.app
```

## 开发

环境要求：

- [Node.js](https://nodejs.org/) 20+
- 较新的稳定版 **Rust**（1.88+），请通过 [rustup](https://rustup.rs/) 安装——不要使用系统
  包管理器里的 `rustc`，它往往版本过旧，无法构建本应用依赖的 ONNX Runtime 绑定。
- Tauri 所需的平台构建工具——请参阅你所用系统的
  [Tauri 环境准备指南](https://v2.tauri.app/start/prerequisites/)（Debian/Ubuntu 上需要
  `libwebkit2gtk-4.1-dev`、`libssl-dev`、`libayatana-appindicator3-dev`、`librsvg2-dev`
  以及标准构建工具）。

```sh
npm install       # 安装前端依赖
npm run tauri dev # 以开发模式运行应用，支持热重载
```

运行前端语言文件的检查：

```sh
npm test
```

### 构建发布安装包

```sh
npm run tauri build
```

会在 `src-tauri/target/release/bundle/` 中生成当前系统的原生安装包。

<h3 id="android">Android</h3>

每个打标签的版本都已附带签名好的 `.apk`/`.aab`（见 [Releases](../../releases)），可像其他
应用一样安装和覆盖升级。只有当你想在已连接的设备或模拟器上做开发时，才需要自行构建。
除上述要求外，还需要 Android SDK、NDK 和 JDK 17+（并设置好 `ANDROID_HOME` 和 `NDK_HOME`）：

```sh
npx tauri android init   # 仅首次需要，生成 gen/android
npx tauri android dev    # 在已连接的设备/模拟器上运行，支持热重载
npx tauri android build --target aarch64          # 已签名的发布版 APK
npx tauri android build --target aarch64 --debug  # 未签名的调试版 APK（体积很大，未剥离符号）
```

发布版 APK 位于
`src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release.apk`。
只有签名后才能安装：先生成一次密钥库，再让 `src-tauri/gen/android/keystore.properties`
指向它（两者都已加入 gitignore；若缺少该属性文件，构建会退回到未签名）：

```sh
cd src-tauri/gen/android/app
keytool -genkeypair -v -keystore unbagrnd-upload-key.jks -alias unbagrnd \
  -keyalg RSA -keysize 2048 -validity 10000
cat > ../keystore.properties <<EOF
storeFile=unbagrnd-upload-key.jks
storePassword=<刚才设置的密码>
keyAlias=unbagrnd
keyPassword=<同一个密码——PKCS12 密钥库不支持单独的密钥密码>
EOF
```

Android 系统原生的证书验证器存在一个
[已知且尚未修复的缺陷](https://github.com/rustls/rustls-platform-verifier/issues/221)：
它会把只提供 CRL 的证书（没有 OCSP URL——自 Let's Encrypt 于 2025 年停止支持 OCSP 后这已是常态）
一律报告为已吊销，导致模型下载直接失败。`models.rs` 的 `http_client()` 中做了规避：
在 Android 上，下载客户端使用内置的 Mozilla 根证书库，完全不经过系统验证器。

在 Android 上，无法用普通的 `std::fs` 读取选取或拖入的图片：文件/照片选择器返回的是
`content://` URI，而不是真实的文件系统路径。因此 `commands.rs` 的 `open_image` 通过
`tauri-plugin-fs` 插件读取，它知道如何借助系统的 ContentResolver 解析这类 URI。
同理，`output_path_for` 在 Android 上并不总能保存到“源文件旁边”（content URI 没有真正的
父目录），此时会退回到应用自身存储中的目录。

### 运行 Rust 测试

```sh
cargo test --workspace   # 在仓库根目录运行——覆盖 core、src-tauri 和 api
```

后端大部分由普通的 `cargo test` 覆盖。唯一的例外是 `core` 中的端到端推理测试
（解码 → 预处理 → 运行模型 → 合成 Alpha 通道），它需要真实缓存的模型文件，默认跳过，
这样全新克隆的仓库运行 `cargo test` 时不必下载 170 MB。本地运行方式：

```sh
UNBAGRND_TEST_MODEL_KEY=silueta \
UNBAGRND_TEST_MODEL_PATH=/path/to/silueta.onnx \
UNBAGRND_TEST_IMAGE_PATH=/path/to/a/photo.jpg \
cargo test --release removes_background_from_a_real_photo -- --nocapture
```

`api` 自身的测试（`cargo test -p unbagrnd-api`）使用临时 SQLite 文件端到端地测试真实的
Axum 路由（鉴权、密钥生命周期、图片校验），无需模型，也无需网络。

### 发布

推送匹配 `v*` 的标签（如 `v0.3.3`）会触发
[`.github/workflows/build.yml`](.github/workflows/build.yml)，构建 macOS（Apple 芯片）、
Windows 和 Linux 的安装包以及已签名的 Android APK/AAB，并全部附加到一个 GitHub 草稿版本中。

版本发布后，请更新 `packaging/aur/*/PKGBUILD` 中的 `pkgver`（并重置 `pkgrel=1`），
更新 `unbagrnd-bin` 中 `.deb` 的校验和（`updpkgsums`），并重新生成 `.SRCINFO`
（`makepkg --printsrcinfo > .SRCINFO`）。

<h2 id="api">API</h2>

一个可自托管的 REST API，封装了与桌面应用完全相同的端侧抠图核心——没有云服务，无需账号，
图片只会发送到你自己的服务器。

### 架构

```text
                 unbagrnd
                     |
          +----------+----------+
          |                     |
     Desktop App             API Server
       (Tauri)                 (Axum)
          |                     |
          +----------+----------+
                     |
              unbagrnd-core
           (models.rs, bg_remove.rs)
                     |
              ONNX Runtime
```

`core/` 中是唯一的一份抠图实现（模型目录、下载/缓存、ONNX Runtime 推理）——桌面应用和
API 都只是对它的封装，不重复实现。参见[项目结构](#project-structure)。

### 快速开始

```sh
git clone https://github.com/zidniryi/unbagrnd.git
cd unbagrnd
cp .env.example .env
# 编辑 .env，设置 UNBAGRND_ADMIN_KEY（例如 `openssl rand -hex 32`）
docker compose up --build
```

```sh
curl http://localhost:8080/health
# {"status":"ok"}
```

交互式 API 文档（Swagger UI）：`http://localhost:8080/docs`。现成的 Postman 集合位于
[`docs/unbagrnd-api.postman_collection.json`](docs/unbagrnd-api.postman_collection.json)。

### 环境变量

完整且带注释的列表见 [`.env.example`](.env.example)。主要变量：

| 变量                                  | 默认值                         | 含义                                         |
| ------------------------------------- | ------------------------------ | -------------------------------------------- |
| `HOST` / `PORT`                       | `0.0.0.0` / `8080`             | 服务器监听地址                               |
| `DATABASE_URL`                        | `sqlite:///data/unbagrnd.db`   | API 密钥元数据存储                           |
| `UNBAGRND_ADMIN_KEY`                  | *（未设置）*                   | `/v1/keys` 必需——见下文                      |
| `UNBAGRND_MODEL_KEY`                  | `silueta`                      | 启动时加载的模型                             |
| `UNBAGRND_MODELS_DIR`                 | `/models`                      | 模型缓存位置                                 |
| `UNBAGRND_MAX_FILE_SIZE_MB`           | `20`                           | 上传大小限制                                 |
| `UNBAGRND_MAX_IMAGE_WIDTH` / `HEIGHT` | `8192`                         | 图片尺寸限制                                 |
| `UNBAGRND_MAX_CONCURRENT_INFERENCES`  | `2`                            | 限制同时进行的 `remove-background` 调用数    |
| `UNBAGRND_MAX_BATCH_SIZE`             | `10`                           | 每个 `remove-background/batch` 请求的图片上限 |
| `UNBAGRND_RATE_LIMIT_PER_MINUTE`      | `60`                           | 每个 API 密钥的限额；`0` 表示禁用；重启后重置 |
| `UNBAGRND_CORS_ORIGINS`               | `*`                            | 逗号分隔的允许列表，或 `*`                   |

### API 密钥管理

所有 `/v1/keys` 路由都要求 `X-Admin-Key: $UNBAGRND_ADMIN_KEY`——普通 API 密钥
（即发给 `/v1/remove-background` 调用方的那种）永远无法创建、列出或吊销其他密钥。
如果未设置 `UNBAGRND_ADMIN_KEY`，这些路由会被禁用（`503`），而不会退回到某个默认凭据。

```sh
curl -X POST http://localhost:8080/v1/keys \
  -H "X-Admin-Key: $UNBAGRND_ADMIN_KEY" \
  -H "Content-Type: application/json" \
  -d '{"name": "my-production-key"}'
# {"id":"...","name":"my-production-key","api_key":"unb_live_...","created_at":"..."}
```

`api_key` 只在创建时返回这一次——服务器只保存它的 SHA-256 哈希（见
`migrations/0001_api_keys.sql` 中的 `key_hash`），请立即保存。`GET /v1/keys` 只列出元数据
（绝不返回密钥或其哈希）；`DELETE /v1/keys/{id}` 立即吊销密钥（软删除，`revoked_at`
保留作为审计记录）。

### 去除背景

```sh
curl -X POST http://localhost:8080/v1/remove-background \
  -H "X-API-Key: unb_live_xxxxxxxxx" \
  -F "image=@photo.jpg" \
  --output result.png
```

返回透明 PNG（`Content-Type: image/png`）。上传内容只在内存中处理，随后丢弃——
不写入磁盘，也不记录日志。

### 批量

```sh
curl -X POST http://localhost:8080/v1/remove-background/batch \
  -H "X-API-Key: unb_live_xxxxxxxxx" \
  -F "images=@photo1.jpg" \
  -F "images=@photo2.jpg" \
  -F "images=@photo3.jpg"
```

单个请求最多 `UNBAGRND_MAX_BATCH_SIZE` 张图片（每个文件重复一次 `images` 字段）。
总是返回 `200`，按上传顺序为每张图片给出一个结果——单个损坏或无法读取的文件不会导致
整批失败：

```json
{
  "results": [
    { "filename": "photo1.jpg", "status": "ok", "image_base64": "..." },
    { "filename": "photo2.jpg", "status": "ok", "image_base64": "..." },
    { "filename": "photo3.jpg", "status": "error", "error": { "code": "UNSUPPORTED_IMAGE", "message": "..." } }
  ]
}
```

每一项仍与单次 `/v1/remove-background` 调用共用同一个
`UNBAGRND_MAX_CONCURRENT_INFERENCES` 信号量，因此大批量请求会在内部排队，而不会让资源占用飙升。

### 接口列表

| 方法     | 路径                          | 鉴权          | 说明                                             |
| -------- | ----------------------------- | ------------- | ------------------------------------------------ |
| `GET`    | `/health`                     | 无            | 存活检查                                         |
| `POST`   | `/v1/keys`                    | `X-Admin-Key` | 创建 API 密钥                                    |
| `GET`    | `/v1/keys`                    | `X-Admin-Key` | 列出 API 密钥元数据                              |
| `DELETE` | `/v1/keys/{id}`               | `X-Admin-Key` | 吊销 API 密钥                                    |
| `POST`   | `/v1/remove-background`       | `X-API-Key`   | 去除一张图片的背景                               |
| `POST`   | `/v1/remove-background/batch` | `X-API-Key`   | 批量去除背景，最多 `UNBAGRND_MAX_BATCH_SIZE` 张 |
| `GET`    | `/docs`                       | 无            | Swagger UI                                       |

错误始终以 JSON 返回：`{"error": {"code": "INVALID_API_KEY", "message": "..."}}`。

### 安全与隐私

- API 密钥：`unb_live_` 加 256 位 CSPRNG 生成的随机熵，静态存储时做 SHA-256 哈希，
  以常数时间比较。从不写入日志（只记录可安全展示的 `key_prefix`）。
- 上传大小、图片尺寸、推理并发数和每个密钥的请求频率都有上限且可配置。
- 本服务器处理的任何内容都不会发送给第三方。没有统计分析，没有遥测，也不依赖任何由
  unbagrnd 运营的服务——与桌面应用一样完全自包含。

### 开发（不使用 Docker）

```sh
cp .env.example .env   # 设置 UNBAGRND_ADMIN_KEY
cargo run -p unbagrnd-api
```

`UNBAGRND_MODELS_DIR`/`DATABASE_URL` 默认指向 `/models`/`/data`，在容器外无法写入——
本地运行时请在 `.env` 中将两者改为本地路径（如 `./tmp/models`、`sqlite://./tmp/unbagrnd.db`）。

### 生产部署

在前面放一个反向代理（Caddy、nginx、Traefik 等）来处理 TLS；`unbagrnd-api` 本身只提供
明文 HTTP。请将 `UNBAGRND_CORS_ORIGINS` 限制为你实际的前端来源而不是 `*`，并像对待其他
生产机密一样对待 `UNBAGRND_ADMIN_KEY`（使用真正的机密管理器，而不是提交到仓库的 `.env`）。

## 模型缓存位置与清除方法

模型保存在应用的本地数据目录中，目录以应用标识符（`com.unbagrnd.app`）命名：

| 操作系统 | 路径                                                    |
| -------- | ------------------------------------------------------- |
| macOS    | `~/Library/Application Support/com.unbagrnd.app/`       |
| Linux    | `~/.local/share/com.unbagrnd.app/`                      |
| Windows  | `%APPDATA%\com.unbagrnd.app\`                           |
| Android  | `/data/user/0/com.unbagrnd.app/models/`（应用私有存储） |

要清除缓存的模型（释放约 170 MB，或强制重新下载），删除该文件夹，或只删除其中的
`isnet-general-use.onnx` 文件即可。应用会在下次需要时重新下载。在 Android 上，没有
root/`adb` 无法浏览该文件夹，请使用应用内设置中的“清除”，或直接卸载应用。

<h2 id="project-structure">项目结构</h2>

一个包含三个 Rust 成员的 Cargo 工作区：共享的推理核心、Tauri 桌面应用和可自托管的
REST API——拆分原因见 [API](#api)。

```
unbagrnd/
  Cargo.toml                # 工作区根（成员：core、src-tauri、api）
  src/                       # 桌面前端：原生 HTML/CSS/JS，无框架
    index.html
    styles.css
    main.js
    i18n.js                   # 翻译层
    locales/                  # 每种语言一个 JSON 文件
  core/                      # unbagrnd-core：唯一的抠图实现
    src/
      models.rs               # 模型目录与下载/缓存（与宿主无关）
      bg_remove.rs             # 预处理、推理、后处理
  src-tauri/                 # 桌面应用——用 Tauri 命令封装 core
    src/
      lib.rs                   # 应用入口、插件与命令注册
      commands.rs              # 暴露给前端的 Tauri 命令
      models.rs                # 对 core::models 的 AppHandle 薄封装
      background.rs, refine.rs # 背景填充/阴影与手动蒙版精修
      matte.rs                 # Alpha 蒙版导出与边缘偏移/平滑/羽化
      settings.rs, system_usage.rs
  api/                        # unbagrnd-api：可自托管的 REST API——用 Axum 封装 core
    src/
      main.rs, config.rs, state.rs, error.rs, openapi.rs
      auth/                    # X-API-Key / X-Admin-Key 提取器
      db/                      # SQLite（sqlx）——API 密钥元数据
      routes/                  # /health、/v1/keys、/v1/remove-background
    tests/api_test.rs
  migrations/                 # API 的 SQLite 数据库迁移脚本（sqlx）
  Dockerfile, docker-compose.yml, .env.example
  .github/workflows/
    build.yml                  # 跨平台桌面与 Android 发布构建
```

## 许可证

MIT——见 [LICENSE](LICENSE)。个人和商业用途均免费。

内置模型 [IS-Net “general use”](https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-general-use.onnx)
采用 Apache-2.0 许可证，从 `rembg`（MIT 许可证）的 GitHub 发布资源下载——见上文
[工作原理](#how-it-works)。

## 参与贡献

欢迎提交 Issue 和 Pull Request。这是一个小而专注的工具；上述
[不可妥协的原则](#unbagrnd)（仅本地运行、免费、设置后离线可用）适用于所有贡献。

### 翻译

应用支持 English 和简体中文，可在“设置 → 语言”中选择（“自动”跟随系统语言）。
如需添加语言，请参阅 [`src/locales/README.md`](src/locales/README.md)。

## 支持

如果 unbagrnd 为你节省了时间，欢迎通过 [Ko-fi](https://ko-fi.com/zidniryi) 支持它的开发。
