# 幻梦境 · Dreamlands

[English](README.en.md)

![塞勒菲斯](docs/pictures/celephais.jpg)

一个可以走进去的洛夫克拉夫特幻梦境。从七十级台阶和沉眠之门开始，走过迷魅森林、乌撒、狄拉斯-琳，
坐黑船翻过世界边缘去月亮背面，骑夏塔克鸟飞向永夜里的卡达斯，最后跃入夕阳之城。

- 地图上的 129 处地方全部建成，六层世界连在一起，中间没有读条。
- 走路、骑马、坐船、骑鸟，或者随意飞行。每处有自己的昼夜、音乐和环境声，共 71 段英文旁白，文字有中文和英文。
- 想照着故事走，就选“故事模式”；想自己逛，就直接入梦。
- 离线运行，Windows 11，建议 RTX 4060 或更好的显卡。

| | |
| --- | --- |
| ![卡达斯](docs/pictures/kadath.jpg) | ![迷魅森林](docs/pictures/wood.jpg) |
| ![月亮背面](docs/pictures/moon.jpg) | ![哨兵山](docs/pictures/sentinels.jpg) |
| ![索兰](docs/pictures/thran.jpg) | ![夕阳之城](docs/pictures/sunset-city.jpg) |

## 直接玩

到 [Releases](../../releases) 下载 `dreamlands-windows-x64.zip`，全部解压，双击“幻梦境.exe”。怎么走、每处看什么，见[攻略](docs/攻略.md)。

## 从零重建

需要 Ubuntu 24.04 或相近的 Linux（x64 或 ARM64 都行，Windows 可用 WSL 2），16 GB 内存，20 GB 空闲硬盘。不需要显卡。

```sh
git clone https://github.com/2498982541/dreamlands && cd dreamlands
tools/setup.sh                       # 系统软件：ffmpeg、Blender 等，要管理员权限
corepack enable                      # 按 package.json 取用 pnpm；Node 要 24 或更新
pnpm install --frozen-lockfile
pnpm masters                         # 取回母带：材质照片、录音、音乐、雕像，约 650 MB，逐个核对
pnpm bake                            # 把整个世界烘出来，四核机器约二十分钟
pnpm dev                             # 打开 http://127.0.0.1:41800
```

```sh
pnpm browser                         # 检查用的无头浏览器
pnpm check                           # 类型、单元测试、引文、基础画面
pnpm package                         # 做出 dist/windows/幻梦境.zip
```

软件装在别处时，照 `.env.example` 写一份 `.env`。

**不用自己的电脑也能重建**：仓库的 Actions 页 → build → Run workflow，GitHub 的机器会从头做一遍，做出 Windows 版供下载。

## 目录

| 位置 | 内容 |
| --- | --- |
| `src/regions/<地方>` | 每个地方一个文件夹：坐标与机位、建造程序、运行时的动静 |
| `src/render`、`src/terrain`、`src/flora`、`src/life` | 画法与材质、地形、草木、人和动物 |
| `src/travel`、`src/vehicles`、`src/routes` | 走跑骑飞、船、各条航程与通路 |
| `src/story`、`src/ui`、`src/audio` | 故事模式、界面与海图、声音 |
| `content` | 文字、旁白、世界数据、乐谱、声音配方、模型程序 |
| `tools/bake`、`tools/world`、`tools/package` | 烘焙、世界合成、打包 |
| `tools/verify` | 各种检查，`package.json` 里的 `verify:*` |
| `tools/node`、`tools/film` | 把画面交给有显卡的机器画；影片的渲染与剪辑 |
| `docs` | 攻略、世界设定、设计决定（`PLAN.md` 第 12 节）、现状与已知问题（`STATUS.md`） |

改程序或加新地方，先读 [AGENTS.md](AGENTS.md)。

## 素材怎么来的

全部可以从程序重新生成。平时不用，`pnpm masters` 取回的就是成品。

| 素材 | 程序 | 命令 |
| --- | --- | --- |
| 人、动物、船、神像 | `content/models/*` | `node content/models/<名字>/build.ts content/masters/models/<名字>.glb` |
| 卡达斯使者、恩格拉尼克神面等雕像 | `src/regions/*/sculpt` | 同目录的 `build.sh`，用 Blender |
| 音乐 | `content/music`、`tools/music` | `python3 -m tools.music.render <主题>` |
| 环境声 | `content/ambience`、`tools/ambience` | `python3 -m tools.ambience.render <名字>` |
| 旁白 | `content/passages.json`、`tools/narration` | `KOKORO=<模型文件夹> python3 tools/narration/speak.py <输出>` |
| 材质照片 | `content/materials.json` | 来自 Poly Haven，CC0 |
| 二十三分钟的影片 | `content/film`、`tools/film` | 见[影片工具](docs/影片工具.md) |

音乐和雕像还要 `tools/setup.sh masters` 装的软件；旁白要 [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx) 和它的模型。

原著全文、已出版的译本和地图不在这里。缺了它们只影响一件事：改动引文后要把英文原文放进 `reference/en`，才能重新核对。

## 许可

程序与自制素材用 [MIT](LICENSE)，第三方内容见 [THIRD_PARTY.md](THIRD_PARTY.md)。
故事与引文出自 H. P. 洛夫克拉夫特，已属公有领域；中文为自译。
