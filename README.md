# DSHSketchUp2023

> **DeepSeek Harness × SketchUp 2023 的桥接插件** —— 让 DSH 里的 AI 直接操作一个正在运行的 SketchUp 2023 会话：建模、执行 Ruby 脚本、检查模型、保存 `.skp`、截取视口。

[English](README.en.md) · [更新记录](CHANGELOG.md) · [问题反馈](https://github.com/ksmengtian/DSHSketchUp2023/issues)

- **当前版本**：`1.0.4`
- **声明适配的 Harness 版本**：DeepSeek Harness `0.4.0-rc.1`（`package.json` → `engines.dsh`: `^0.4.0-rc.1`）
- **本版实测环境**：DSH `0.4.0-rc.2`（兼容范围 `^0.4.0-rc.1`）· SketchUp Pro 2023 `23.0.367` · Ruby `2.7.2` · Windows 11
- **仓库 Topics**：`dsh-plugin`、`deepseek-harness`、`dsh`、`sketchup`、`sketchup-2023`、`3d-modeling`、`parametric-design`
- **许可证**：本仓库的新增与修改采用 [MIT + NO CLAUDE License（MITNC-1.0）](LICENSE)；上游 [summersummer-liu/dsh-su](https://github.com/summersummer-liu/dsh-su) 的原代码仍按 MIT 授权，其版权声明与许可全文见 [LICENSES/dsh-su-MIT.txt](LICENSES/dsh-su-MIT.txt)，许可范围说明见 [NOTICE.md](NOTICE.md)

![DSHSketchUp2023 参数楼梯示例](docs/preview.png)

## 功能说明

装上 **DSHSketchUp2023** 后，DeepSeek Harness 的智能体就不再只是给出一段“怎么做”的文字，而是可以直接把模型做出来：

- **直接驱动 SketchUp 2023**：插件通过本机 `127.0.0.1:47311` 的 JSON-lines TCP 桥接，控制一个常驻的 SketchUp 会话；10–100 ms 级别往返，不必每次重启软件。
- **9 个智能体工具**：检查状态、安装扩展、启动/复用会话、执行 Ruby 任务脚本、执行 Ruby 片段、保存 `.skp`、安全重开 `.skp`、截取视口 PNG、关闭会话。
- **开箱可用的内置扩展**：`DSH Bridge` SketchUp 扩展随插件自带；`su_ensure` / `su_install_extension` 会自动复制到 SketchUp 的 `Plugins` 目录，并随版本更新。常驻 SketchUp 后，扩展自动启动桥接服务。
- **内置 `su_kit` 量模工具包**：任务脚本只需 `require 'su_kit'`，即可用米制参数画盒子（`box` / `box_f`）、圆柱（`cylinder` / `cyl_f`）、任意多边形拉伸（`polygon_extrude`）、线、弧、材质、图层（Tag）、相机、截图、包围盒校验等。
- **安全重开与可复现截图（1.0.4）**：`su_open` 在活动模型有未保存改动时先把恢复副本另存到桥接临时目录，再打开目标文件，不会卡在 SketchUp 的“是否保存更改？”模态框；`su_capture` 默认恢复截图前的相机，并支持明确的透视/正交相机参数；`su_status` 同时给出顶层与递归统计。
- **内置 `sketchup-modeling` 技能**：自动指导 Agent 按 SketchUp 2023 / Ruby 2.7 的正确做法建模，包含常见坑位（如 Ruby 2.7 语法限制、分组操作、`add_3d_text` 单位、`add_arc` 法线等）。
- **参数化建模**：把尺寸写进 Ruby 任务脚本（或 `su_run` 的 `args`），一次生成整部楼梯/栏杆/构件；改参数再跑一遍即可换尺寸，特别适合参数楼梯、踏步、梯梁、平台、扶手等重复性设计。
- **中文界面说明**：插件管理器中的标题和功能说明提供中文（`locale/zh.json`）与英文（`locale/en.json`）两个版本，并附带中文详细说明与示例图。
- **安全默认值**：`su_run`、`su_save`、`su_open`、`su_capture` 的路径默认限制在 DSH 当前会话工作区内；保存和截图默认拒绝覆盖已存在的文件，需要显式 `allow_overwrite: true`；`su_ensure` 不会在已有别的桥接时静默重置文档。
- **模型结构便于继续编辑**：脚本生成的模型按 `01-踏板`、`02-钢梯梁`、`03-顶部平台`、`04-底部楼板`、`05-木扶手`、`06-中横杆`、`07-栏杆立柱` 等独立群组组织，并用对应的 Tag（图层）配色；在 SketchUp 中可单独显隐、量尺寸和继续修改。

> 这是建模辅助工具，不是结构计算或施工图软件；不替代结构、防火、防滑、规范合规等专业校核。

## 安装

### 方式 A：从 DSH 的插件页面安装（推荐，需要本机有 Git）

1. 打开 DeepSeek Harness 的 **插件（Plugins）** 页面；
2. 选择添加插件 / 安装外部插件，把下面这个 Git 安装源粘贴进去并确认：

   ```text
   github:ksmengtian/DSHSketchUp2023
   ```

   或者直接使用仓库地址：

   ```text
   https://github.com/ksmengtian/DSHSketchUp2023
   ```

3. 安装成功后，在插件列表启用 **DSHSketchUp2023**。插件会热加载，无需重启 DSH；如果安装前的 DSH 没有 HMR，则重启 DSH 使插件生效。
4. 若本机之前装过旧的 `dsh-su`，请先移除/禁用旧插件，避免两个插件同时注册 `su_*` 工具和 `sketchup-modeling` 技能造成工具名冲突。

> 说明：DSH 内置的 `plugin_manager` 安装 GitHub 源时会调用 `git ls-remote`，且 pnpm 安装 Git 包也依赖 Git，因此请先确保本机 `git` 在 PATH 中可用。若不想装 Git，可使用方式 B 的发布压缩包安装。

### 方式 B：从 GitHub Release 的离线包安装（不需要 Git）

1. 打开 [Releases](https://github.com/ksmengtian/DSHSketchUp2023/releases)，下载 `dsh-sketchup-2023-1.0.4.tgz`；
2. 在 DSH 的 **插件（Plugins）** 页面选择添加插件，把下载好的 `.tgz` 的绝对路径作为安装源输入，例如：

   ```text
   C:\Users\你的用户名\Downloads\dsh-sketchup-2023-1.0.4.tgz
   ```

3. 安装成功后启用 **DSHSketchUp2023**。

### 首次使用：让 SketchUp 就绪

不需要手工安装 SketchUp 扩展。直接对 DSH 说：

> 用 SketchUp 建一个参数楼梯……

Agent 会先调用 `su_status`，再调用 `su_ensure`：自动把自带的 `DSH Bridge` 扩展写入 SketchUp 2023 的插件目录，启动 SketchUp（或复用一个已经在运行且带桥接的实例），等待 `127.0.0.1:47311` 就绪，然后把文档长度单位设为米。

首次使用前的要求：

- Windows 10 / 11；
- SketchUp Pro **2023**（在 `23.0.367` 上实测；中文版模板 `zh-CN` 会自动探测，其他语言模板也有回退）；
- DeepSeek Harness `0.4.0-rc.1`（`engines.dsh` 声明范围 `^0.4.0-rc.1`）；
- Node.js ≥ 22.12（DSH 桌面版自带运行时）。

## 怎么用

### 交给 Agent：直接说尺寸和要求

**参数化直跑钢木楼梯**示例提示词：

> 用 SketchUp 建一部参数化直跑钢木楼梯：层高 3000mm，18 步，踏面宽 280mm，梯段净宽 1200mm，踏板厚 40mm；两侧用 60mm 宽、240mm 高的深色钢梯梁；木扶手顶距踏步前缘 900mm，顶部平台进深 1200mm。建完给预览图，并保存 .skp。

**改参数**：

> 把层高改成 3300mm，踏步数改成 20 步，梯段净宽改成 1100mm，其他参数不变，重建并保存。

Agent 的典型执行流程：

```text
su_status    → 检查 SketchUp 是否已运行、桥接端口是否可达
su_ensure    → 安装/更新扩展、启动或复用 SketchUp 会话、单位设为米
su_run       → 在 SketchUp 里执行工作区内的 .rb 参数建模脚本
su_eval      → 需要时执行一小段 Ruby（读模型、量尺寸、改属性）
su_capture   → 截取视口 PNG，用 read_image 看图检查
su_save      → 保存 .skp 到当前会话工作区（默认不覆盖已有文件）
su_open      → 需要时安全重开/重载 .skp（脏模型先落恢复副本，不弹模态框）
```

### 9 个工具一览

| 工具 | 作用 |
|---|---|
| `su_status` | 检查桥接是否可用、当前模型、扩展版本、SketchUp 可执行文件/模板探测结果 |
| `su_install_extension` | 把内置 `DSH Bridge` SketchUp 扩展复制到 `Plugins` 目录并更新版本；已开着的 SketchUp 需重启加载 |
| `su_ensure` | 安装/更新扩展 → 复用或启动 SketchUp → 等桥接就绪 → 设置单位；`fresh: true` 会重置当前文档（破坏性，仅明确意图时用） |
| `su_run` | 运行工作区内的 `.rb` 任务脚本，返回脚本里的 `$dsh_result` 与耗时；可传 `$ARGS` |
| `su_eval` | 直接在 SketchUp 顶层执行一段 Ruby 代码，适合检查、量取、小修改 |
| `su_save` | 把当前模型保存为工作区内 `.skp`，返回路径与字节数；默认拒绝覆盖 |
| `su_open` | 安全打开工作区内 `.skp`；省略 `path` 重载当前文件；脏模型默认先把恢复副本存到桥接临时目录再打开；`on_modified: "error"` 可改为拒绝打开；支持 `timeout_ms` |
| `su_capture` | 把当前视口输出为工作区内 PNG/JPG；可指定宽高、`zoom`、`restore_view` 和米制 `camera`（透视 `fov_deg` 或正交 `ortho_height_m`）；默认恢复截图前相机、拒绝覆盖 |
| `su_stop` | 关闭当前承担桥接的 SketchUp 会话（不弹保存确认，必要时自动临时另存） |

### 安全重开与相机（1.0.4）

```text
su_save(output_path: "model.skp")
su_open()                                  # 重载当前文件；若有未保存改动，先落恢复副本
su_open(path: "model.skp", on_modified: "error")   # 脏模型时直接拒绝，不打开
```

- `su_open` 返回 `modifiedBefore`、`reloaded`、`recoveryPath`；`recoveryPath` 非空时，磁盘上保留了一份打开前的未保存内容，可按需检查或删除。恢复副本位于 `%LOCALAPPDATA%\dsh-su\tmp\recovery\`。
- `su_capture` 示例：`su_capture(output_path:"qa.png")` 默认先 `zoom_extents`，截图后恢复旧视角；指定 `camera` 时不再自动 `zoom_extents`，例如：

  ```json
  {"eye_m":[3,-3,2],"target_m":[0.6,0.6,1],"perspective":true,"fov_deg":45}
  ```

  正交示例：`{"eye_m":[0,0,5],"target_m":[0,0,0],"perspective":false,"ortho_height_m":6}`。若传 `camera` 又显式 `zoom:true` 会被拒绝；`restore_view:false` 才会保留新视角。
- `su_status.model` 同时给出 `counts_direct`（仅顶层）与 `counts_deep`（递归到组/组件实例内部）；原有的 `edges/faces/groups/components/images` 仍只统计顶层，以保持兼容。

### `su_run` 的参数化任务脚本约定

1. 任务脚本必须位于**当前 DSH 会话工作区**内，扩展名 `.rb`；
2. 脚本通常以 `require 'su_kit'` 开头；
3. 用 `$ARGS`（哈希，键值都是字符串）读取调用参数；
4. 用 `$dsh_result = {...}` 设置返回给 DSH 的结果（必须是 JSON 安全值）；
5. 对体量大的模型把整体包在 `model.start_operation('名称', true)` … `model.commit_operation` 里，提高速度并保证可撤销；
6. 常用 API：
   - `SuKit::Kit.new`；`k.reset`；`k.units(:m)`；
   - `k.material('名称', 'RRGGBB')`、`k.tag('图层名', 'RRGGBB')`、`group.layer = tag`；
   - `k.box_f(group, cx, cy, cz, sx, sy, sz, material)`（中心 x/y、底面 z、宽、深、高，单位米）；
   - `k.box(min, sx, sy, sz, tag: '...')`、`k.cylinder(center, r, h, ...)`、`k.polygon_extrude(points, h)`；
   - `k.camera(eye, target, up, lens: 45)`、`k.capture(path, w, h)`、`k.bbox_m`、`k.counts`。

可参考同仓库附带的[参数楼梯示例工程](https://github.com/ksmengtian/DSHSketchUp2023/tree/main/examples/parametric-stair)（`examples/parametric-stair/tasks/straight_stair.rb`）：支持层高 `H`、踏步数 `N`、踏面宽 `b`、梯段净宽 `W` 等 16 个参数；使用时把 `examples/parametric-stair` 复制到当前会话工作区，再通过 `su_run` 的 `args` 覆盖即可。例如：

```text
su_run(script: "examples/parametric-stair/tasks/straight_stair.rb",
       args: { "H": "3300", "N": "20", "b": "280", "W": "1100" })
```

> 示例仅演示几何参数化建模，不代表结构安全或规范合规。

## 配置

插件默认无需配置即可自动探测 SketchUp 2023 可执行文件、中文 `zh-CN` 模板和 Plugins 目录。要自定义路径时，在 DSH profile 的 `cordis.patch.yml` 中按行 id `dsh-sketchup-2023` 覆盖配置，例如：

```yaml
- id: dsh-sketchup-2023
  name: dsh-sketchup-2023
  config:
    sketchupExecutable: 'C:\Program Files\SketchUp\SketchUp 2023\SketchUp.exe'
    templatePath: 'C:\Program Files\SketchUp\SketchUp 2023\Resources\zh-CN\Templates\Temp01a - Simple.skp'
    restrictToWorkspace: true
    autoInstallExtension: true
    registerSkill: true
```

| 配置键 | 默认值 | 说明 |
|---|---|---|
| `sketchupExecutable` | 自动探测 | SketchUp 2023 的 `SketchUp.exe` 路径；留空则自动探测 `Program Files`、`D:\su`、`SU_EXE` 等候选 |
| `templatePath` | 自动探测 | 启动 SketchUp 时打开的 `.skp` 模板路径；留空自动探测常见模板 |
| `pluginsDirectory` | `%APPDATA%\SketchUp\SketchUp 2023\SketchUp\Plugins` | SketchUp 2023 插件目录 |
| `host` | `127.0.0.1` | 桥接监听地址（只建议本地回环地址） |
| `port` | `47311` | 桥接端口；一台机器同时只建议一个实例占用 |
| `timeoutMs` | `180000` | 单次桥接命令超时（毫秒） |
| `launchTimeoutMs` | `240000` | 启动 SketchUp 后等待桥接出现的超时（毫秒） |
| `maxOutputChars` | `20000` | 返回文本输出上限（字符） |
| `restrictToWorkspace` | `true` | `su_run`、`su_save`、`su_open`、`su_capture` 路径限制在当前 DSH 会话工作区 |
| `autoInstallExtension` | `true` | `su_ensure` 时自动安装/更新内置 SketchUp 扩展 |
| `registerSkill` | `true` | 注册内置 `sketchup-modeling` 技能 |

## 限制与注意事项

- 仅 Windows 10/11 + SketchUp Pro **2023** 为实测目标（`23.0.367`，Ruby 2.7.2）。其他版本可能可用但未验证。
- 桥接仅监听本机 `127.0.0.1:47311`，它是 DSH 和 SketchUp 之间约定的通信端口，连接时不需要用户名、密码或令牌；请把它当作同一 Windows 用户下的本机开发工具使用。
- 一台机器只能有一个 SketchUp 实例拥有端口 `47311`；其他实例需要重启/退出才能接管。
- `su_ensure(fresh: true)` 会清空当前文档内容，只在明确要重置时使用。
- 如果 SketchUp 已经打开的是旧版扩展（例如早期测试版的 0.1.1），需要更新扩展或重启 SketchUp，让它加载新版 `DSH Bridge`。`su_ensure` 会自动把磁盘上的扩展更新为 1.0.4。
- 不要在有未保存修改的模型上用 `su_eval` 直接调 `Sketchup.open_file`：SketchUp 原生保存提示会阻塞桥接。用 `su_open`（默认 `on_modified: "autosave"`）或先 `su_save`。
- 生成的模型只是几何模型，不含结构计算、承载力、连接节点、规范合规结论；实际工程请另行校核。

## 目录结构

```text
DSHSketchUp2023/
├── index.js                     # DSH Host 插件入口：注册 9 个 su_* 工具与技能
├── cordis.patch.yml             # DSH bundle patch：插入 dsh-sketchup-2023 行
├── package.json                 # 包名 dsh-sketchup-2023；版本、engines.dsh、关键词、导出
├── locale/zh.json / en.json     # 插件管理器中文 / 英文标题、功能说明、详情文档路径
├── icon.svg                     # 原创参数楼梯图标
├── docs/preview.png             # 插件详情页功能示例图；docs/DETAIL*.md 仅含这一行图
├── lib/su-bridge.js             # Node 侧 SketchUp TCP JSON-lines 客户端
├── lib/sketchup-extension.js    # 扩展安装、路径探测、启动/等待/关闭桥接
├── sketchup/dsh_su_bridge.rb    # SketchUp 扩展加载器
├── sketchup/dsh_su_bridge/      # main.rb / server.rb / su_kit.rb / VERSION
├── skills/sketchup-modeling/    # 内置 Agent 技能
├── scripts/build-artifacts.py   # 构建 .rbz（SketchUp 扩展）、.zip 与 .tgz（DSH 插件包）
├── test/unit.mjs                # 插件模块 / 工具 / 技能注册单元测试
├── test/manifest.mjs            # 包清单、中文元数据、兼容版本和资源完整性测试
├── test/integration.mjs         # 真实 SketchUp 集成测试（会启动/退出独立 SU 会话）
├── test/tools-e2e.mjs           # 真实插件工具端到端测试（含1.0.4安全重开/相机/递归统计场景）
├── examples/parametric-stair/   # 参数楼梯示例：建模脚本、使用说明、模型与预览
└── README.md / README.en.md / CHANGELOG.md / LICENSE
```

## 维护与发布

- 源码仓库：<https://github.com/ksmengtian/DSHSketchUp2023>
- 问题反馈：<https://github.com/ksmengtian/DSHSketchUp2023/issues>
- 修改后本地校验：

  ```sh
  npm test
  ```

  其中 `npm test` 只跑不依赖 SketchUp 的单元测试与清单测试；`npm run test:live` 会真实启动/关闭 SketchUp，运行前先保存好打开的模型；`npm run test:tools` 运行工具级端到端测试（同样会启动/关闭独立测试会话）。

- 打包发布物（需要 Python 3）：

  ```sh
  npm run build-artifacts
  ```

  会在 `dist/` 生成：
   - `dsh-sketchup-2023-1.0.4.tgz`：可直接给 DSH 插件管理器安装的本地路径包；
   - `dsh-sketchup-2023-1.0.4.zip`：可手动解压的 DSH 插件包；
   - `dsh-sketchup-2023-sketchup-1.0.4.rbz`：可单独用 SketchUp Extension Manager 安装的扩展包。

- 发新版时：改 `package.json` 的 `version`、同步 `sketchup/dsh_su_bridge/VERSION`、更新 `CHANGELOG.md`，在 GitHub 发布对应 tag 和 Release（附 `.tgz` / `.rbz` 资产）。

## 社区发现与兼容声明

- **GitHub Topic**：仓库已设置 `dsh-plugin`（官方建议的发现标签），并附带 `deepseek-harness`、`dsh`、`sketchup`、`sketchup-2023`、`3d-modeling`、`parametric-design` 等标签，方便 DSH 插件市场、聚合站和社区索引扫描收录。
- **Harness 版本**：`package.json` → `engines.dsh` 声明为 `^0.4.0-rc.1`，本版在 DSH 0.4.0-rc.2 上安装加载并运行验证；社区索引/插件页可据此显示兼容性。`keywords` 中带 `dsh-plugin`、`deepseek-harness`、`dsh`、`harness` 关键词。
- 如果您是市场维护者或索引作者：安装 spec 可使用 `github:ksmengtian/DSHSketchUp2023` 或 Release 中的 `.tgz` 资产。

## 致谢与许可

本项目基于 [summersummer-liu/dsh-su](https://github.com/summersummer-liu/dsh-su) 0.1.1 改写而来，保留原 `su_*` 工具名、`su_kit` 和 `dsh_su_bridge` SketchUp 扩展以保持兼容。上游 `dsh-su` 原代码仍按 MIT License 授权，其版权声明与许可全文保留在 `LICENSES/dsh-su-MIT.txt`；ksmengtian 的新增与修改按 MITNC-1.0 授权，全文见 `LICENSE`，范围说明见 `NOTICE.md`。主要改动：

1. 插件更名为 **DSHSketchUp2023**（包名 `dsh-sketchup-2023`），当前版本 `1.0.4`；
2. 1.0.0 修复 DSH 0.3 下的两处输出 schema（`su_ensure` 的 `ping`、`su_stop` 的 `quit`）；1.0.3 将 `engines.dsh` 升级为 `^0.4.0-rc.1`，改用 `ctx.workingDirectory.get(session)` 获取当前会话工作区，保留 `session.header.cwd` 作为回退；1.0.4 新增 `su_open` 安全重开、`su_capture` 相机/视角恢复、递归统计，并改进超时诊断；
3. 增加完整中文 README、中文/英文插件管理器元数据（`locale/*.json`）、中文详情文档、功能示例图和原创图标；
4. 完善 Harness 标签、版本元数据、测试和 GitHub 维护/发布说明；
5. 内置 SketchUp 扩展版本同步为当前插件版本（`1.0.4`，功能代码保持同一套桥接实现）。

许可证：[MITNC-1.0](LICENSE) · [上游 dsh-su MIT 许可](LICENSES/dsh-su-MIT.txt) · [NOTICE](NOTICE.md)。
