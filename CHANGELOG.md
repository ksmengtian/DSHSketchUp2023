# Changelog

本项目版本号从 `1.0.0` 开始独立维护；上游 `dsh-su` 的 0.1.0 / 0.1.1 记录保留在下方。

## 1.0.3 — 2026-12-29

- 适配最新 DeepSeek Harness：当前运行版本 `0.4.0-rc.1`（npm latest 同为 `0.4.0-rc.1`）。旧版 1.0.2 的 `engines.dsh: ^0.3.0-rc.4` 不包含该版本，会被插件管理器以 `incompatible-version` 拒绝加载。
- 更新 `engines.dsh` 为 `^0.4.0-rc.1`，可选 peer 依赖同步为 `@deepseek-ai/dsh-tools: ^0.4.0-rc.1`、`@deepseek-ai/schemastery: ^3.21.0`。
- 对照 0.3.0-rc.4 → 0.4.0-rc.1 的官方升级指南及已安装源码：`defineTool` 参数/输出 schema/`render` 内容块、`ctx.tools.register(tool)`、`ctx.skills.register(registration)`、`ToolRunContext.agent/signal` 接口保持兼容。
- 适配 DSH 0.4 工作区模型：注入 `workingDirectory` 服务，`sessionWorkspace` 优先用 `ctx.workingDirectory.get(session)` 读取当前会话工作区（随工作区/工作树切换），`session.header.cwd` 仅作回退。
- 更新中文/英文插件说明中的 Harness 兼容版本；插件版本与内置 SketchUp 扩展版本同步升级为 1.0.3。
- 单元测试、清单/元数据测试及 DSH 0.4.0-rc.1 本机安装实测通过。

## 1.0.2 — 2026-12-22

- 将本仓库的新增与修改部分更新为 **MIT + NO CLAUDE License（MITNC-1.0）**，全文见 `LICENSE`；`package.json` 的 `license` 字段按 MITNC 官方应用说明改为 `SEE LICENSE IN LICENSE`。
- 上游 `dsh-su` 原代码仍为 MIT 授权，其原始版权声明和许可全文保留在 `LICENSES/dsh-su-MIT.txt`，并在 `NOTICE.md` 说明许可范围；`LICENSE` 与扩展 `.rbz` 包中也随附上游声明。
- 插件版本与内置 SketchUp 扩展版本同步升级为 1.0.2；运行时功能与 1.0.1 相同。

## 1.0.1 — 2026-12-19

- 修改中文插件管理器说明：路径默认限于当前会话工作区，桥接仅监听本机 127.0.0.1:47311 DSH 和 SketchUp 之间约定的通信端口，连接时不需要用户名、密码或令牌。
- 英文说明与 README 的限制说明同步改为同一含义。
- 插件版本与内置 SketchUp 扩展版本同步升级为 1.0.1；代码功能与 1.0.0 相同。

## 1.0.0 — 2026-12-19

更名并独立为 **DSHSketchUp2023**（包名 `dsh-sketchup-2023`；GitHub 仓库 `ksmengtian/DSHSketchUp2023`）。

- 插件名称：显示名 **DSHSketchUp2023**，Cordis 插件导出名 `DSHSketchUp2023`，行 id `dsh-sketchup-2023`。
- 兼容声明：`engines.dsh` 设为 `^0.3.0-rc.4`，`engines.node` 设为 `>=22.12.0`；在 DSH 0.3.0-rc.4 上实测。
- 修复 DSH 0.3 的输出 schema 校验：`su_ensure` 的 `ping`、`su_stop` 的 `quit` 补入 `output.schema`。
- 放宽 `@deepseek-ai/dsh-tools` 的 peer 范围至 `^0.3.0-rc.4`，`@deepseek-ai/schemastery` 至 `^3.20.1`（两者仍为可选 peer，兼容性由 `engines.dsh` 决定）。
- 新增中文插件功能说明：`README.md`（完整中文）、`locale/zh.json`、`locale/en.json`、`docs/DETAIL.zh.md`、`docs/DETAIL.md`。
- 新增原创楼梯图标 `icon.svg`（36×36，自包含 SVG）与插件详情示例图 `docs/preview.png`。
- 新增 Harness 社区发现元数据：`keywords` 含 `dsh-plugin`、`deepseek-harness`、`dsh`、`harness` 等；README 说明 GitHub Topics 的设置；准备好 GitHub Release 资产和安装说明。
- 同步内置 SketchUp 扩展的 `VERSION` 为 `1.0.0`；`dsh_su_bridge` 扩展标识、`su_*` 工具名、`sketchup-modeling` 技能名保持兼容。
- 增加 `test/manifest.mjs` 测试包标识、中文元数据、详情图、图标、兼容版本与补丁行；`npm test` 已在本机通过。
- 附带 `examples/parametric-stair/` 参数楼梯示例（16 个参数，默认 H3000 / N18 / b280 / W1200）。
- 将 `README.en.md` 更新为新的项目名与说明；`README.md` 为中文主文档。

### 上游 0.1.1 / 0.1.0

- 0.1.1（2026-10-22）：工具 renderer 改为返回 DSH content parts；修复 `render(args, value)` 回调错误；单元测试覆盖渲染契约。
- 0.1.0（2026-10-22）：首个版本，提供 8 个 `su_*` 工具、`DSH Bridge` SketchUp 扩展、`su_kit` 工具包和 `sketchup-modeling` 技能。
