# DSHSketchUp2023 1.0.4 发布验证记录

> 验证日期：2027-01-01（Asia/Shanghai）  
> 环境：Windows 11 · SketchUp Pro 2023 `23.0.367` · Ruby `2.7.2` · DSH `0.4.0-rc.2` · Node `v24.22.3`  
> 兼容范围保持 `engines.dsh: ^0.4.0-rc.1`，未收紧到单一 rc。  
> 验证来源：`E:\DS工作区\DSHSketchUp2023`；已在本地完成构建并安装到 DSH profile。

## 1. 1.0.4 变更清单

1. **`su_open`（新增第9个工具）**
   - 打开工作区内 `.skp`；省略 `path` 时重载当前文件；
   - 活动模型有未保存更改时，默认 `on_modified:"autosave"`：先写入 `%LOCALAPPDATA%\dsh-su\tmp\recovery\open_recovery_*.skp`，再调用 `Sketchup.open_file`，避免原生“是否保存更改？”模态框卡住桥接；
   - `on_modified:"error"` 时不打开，返回“unsaved changes”错误；
   - 返回 `opened / path / title / modified / reloaded / modifiedBefore / onModified / recoveryPath`。
   - 服务端 `cmd_open` 同步具备上述保护（不再是裸 `open_file`）。
2. **`su_capture` 改进**
   - 新增 `restore_view`，默认 `true`；即使默认执行 `zoom_extents`，写图后也会把截图前相机恢复；
   - 新增可选 `camera`（米制）：`eye_m`、`target_m`、`up`，透视 `fov_deg` 或正交 `ortho_height_m`；
   - 指定 `camera` 且没有显式 `zoom` 时，不再自动 `zoom_extents`；`camera` 与 `zoom:true` 组合会报错；
   - 返回 `zoomed / cameraApplied / viewRestored`，便于确认副作用。
3. **`su_status` 深层统计**
   - `model.counts_direct`：仅顶层直接实体；
   - `model.counts_deep`：递归进入 Group / ComponentInstance 定义；
   - 原顶层 `edges/faces/groups/components/images/entities_total` 字段保持，兼容旧调用。
4. **超时诊断**
   - `lib/su-bridge.js` 超时错误现在提示可能是模态对话框或长同步 Ruby 任务，并建议重开用 `su_open`，不要在脏模型上直接调 `open_file`。
5. **构建与文档**
   - `scripts/build-artifacts.py` 新增 npm 兼容 `.tgz`（`package/` 前缀）输出；
   - 包版本、内置扩展 `VERSION` 同步为 `1.0.4`；README/README.en/CHANGELOG/locale/skill 同步更新；
   - 工具数量由8个变为9个。

## 2. 自动化测试结果

| 命令 | 结果 |
|---|---|
| `node test/unit.mjs` | 通过；`DSHSketchUp2023` 1.0.4，工具清单9个且包含 `su_open`，`su_capture` 新参数与 `su_open` 输出 schema 校验通过 |
| `node test/manifest.mjs` | 通过；package/版本1.0.4、CHANGELOG含1.0.4、locale/图标/许可/RBZ版本一致 |
| `node test/integration.mjs` | 通过；真实SketchUp+桥接1.0.4，保存`.skp`与截图成功，`info.model`已含 `counts_direct/counts_deep` |
| `node test/tools-e2e.mjs` | 通过；详见下表 |
| DSH 运行时实机调用 | 通过；安装1.0.4后调用 `su_ensure`、`su_open(on_modified="autosave")`、`su_status`、`su_capture(camera...)`、`su_stop` 均成功 |

`tools-e2e.mjs` 关键输出：

- `ensured.extension.installedVersion = 1.0.4`
- 截图默认 `zoom`：`zoomed=true, cameraApplied=false, viewRestored=true`；前后相机 `eye/target/up/fov/height/aspect_ratio` 对比通过
- 显式透视相机：`cameraApplied=true, viewRestored=true`，相机参数恢复通过
- 显式正交相机 `ortho_height_m=3`：`cameraApplied=true, viewRestored=false`；实读 `perspective=false`、`height=3m`、`aspect_ratio=1024/768`
- 非法组合 `camera + zoom:true`：按预期拒绝
- 嵌套组统计：`counts_direct.groups=1`，`counts_deep.groups=2`；旧 `groups` 字段仍等于顶层计数
- 脏模型 `on_modified:"error"`：按预期拒绝
- 脏模型 `on_modified:"autosave"`：`modifiedBefore=true`、`modified=false`、`recoveryUsed=true`；恢复SKP存在且可读；重开后未保存的嵌套组不在目标文件中
- 干净模型重载：`recoveryPath=null`、`modifiedBefore=false`、`reloaded=true`
- 工作区外路径：按预期拒绝
- 退出：`su_stop` 正常关闭

DSH 运行时实机调用记录：

- DSH 插件管理器报告 `dsh-sketchup-2023 1.0.4` 安装成功、`application=applied`；`su_status` 返回 `packageVersion/bundledVersion/installedVersion` 均 `1.0.4`。
- 在 DSH 调用 `su_open(on_modified:"autosave")`：`modifiedBefore=true → modified=false`，返回恢复文件 `open_recovery_20270101_124713_668.skp`（12,791 B）；根模型未被保存覆盖。
- 在 DSH 调用 `su_capture`（900×700，显式透视相机）：返回 `zoomed=false, cameraApplied=true, viewRestored=true`，PNG 可正常查看。
- 测试用 `.skp`、截图、恢复副本和临时目录已删除；SketchUp 已退出。

## 3. 1.0.4 构建产物

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `dist/dsh-sketchup-2023-1.0.4.tgz` | 464,325 | `D2B5FC6BA1535EC1C18288354267532D38B8C124A2C454EE2C5351E8B38AA1F7` |
| `dist/dsh-sketchup-2023-1.0.4.zip` | 470,665 | `7E4332860350F1D27937E23D8DF299D23243F8150C5047467CAAA003E94E409B` |
| `dist/dsh-sketchup-2023-sketchup-1.0.4.rbz` | 20,027 | `EFB535497B38AA8A1F81709FB1FA938E6BF6520FAA166B261729C94C9A2020AE` |

- `.tgz` 的30个条目全部为 `package/` 前缀，内含1.0.4的 `package.json`、`index.js`、扩展文件、技能、文档、示例；不包含 tests/dist。
- 当前 DSH profile 依赖已更新为 `file:E:/DS工作区/DSHSketchUp2023/dist/dsh-sketchup-2023-1.0.4.tgz`；安装后的核心代码文件与源码逐文件哈希一致。
- 本地 DSH 运行时已加载1.0.4（工具描述中已出现新的 `su_open` 与 `su_capture` 参数）。

## 4. 明确未包含在此次插件版本内的建议项

1. **P2 异步长任务进度/取消**：未实现。`su_run`/`su_eval` 仍为 SketchUp 主线程同步执行；本次仅改进了超时提示，并建议拆分脚本。真正的异步作业需要主线程分片架构，1.0.4 不做半成品。
2. **模型树导出/模型指纹/版本差异工具**：本次实现了递归计数（`counts_deep`），但未新增独立的 `su_tree`/指纹比对工具；仍可通过本项目 `export_stage19_model.rb` 这类脚本生成节点树。
3. **AutoCAD Core Console 包装器**：属于工程出图工具链，不是 DSHSketchUp2023 插件运行时；本次未并入插件。
4. **GitHub Release/标签推送**：不属于本地 1.0.4 功能改动；v1.0.4 的 GitHub 提交、标签和 Release 由发布步骤单独完成。

## 5. 快速验证命令

```powershell
$node = 'C:\Users\ksmen\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe'
cd 'E:\DS工作区\DSHSketchUp2023'
& $node test/unit.mjs
& $node test/manifest.mjs
& $node test/integration.mjs   # 会独占启动/退出一个测试用 SketchUp 会话
& $node test/tools-e2e.mjs     # 1.0.4 安全重开/相机/递归统计实机验证
```
