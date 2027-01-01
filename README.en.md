# DSHSketchUp2023

> A **DeepSeek Harness ↔ SketchUp 2023 bridge plugin** that lets a DSH agent drive a live SketchUp 2023 session: model parametric geometry, run Ruby, inspect the model, save `.skp` files and capture viewport PNGs.

[中文说明](README.md) · [Changelog](CHANGELOG.md) · [Issues](https://github.com/ksmengtian/DSHSketchUp2023/issues)

- **Version**: `1.0.4`
- **Declared DSH compatibility**: DeepSeek Harness `0.4.0-rc.1` (`package.json` → `engines.dsh: ^0.4.0-rc.1`)
- **Verified here**: DSH `0.4.0-rc.2` (compatibility range `^0.4.0-rc.1`), SketchUp Pro 2023 `23.0.367`, Ruby `2.7.2`, Windows 11
- **GitHub topics / keywords**: `dsh-plugin`, `deepseek-harness`, `dsh`, `harness`, `sketchup`, `sketchup-2023`, `3d-modeling`, `parametric-design`
- **License**: new and modified work in this repository is under the [MIT + NO CLAUDE License (MITNC-1.0)](LICENSE); upstream [summersummer-liu/dsh-su](https://github.com/summersummer-liu/dsh-su) code remains under MIT, with its notice and full license in [LICENSES/dsh-su-MIT.txt](LICENSES/dsh-su-MIT.txt) and scope explanation in [NOTICE.md](NOTICE.md)

![DSHSketchUp2023 parametric staircase example](docs/preview.png)

## What it does

- Drives a warm SketchUp 2023 session over a local JSON-lines TCP bridge on `127.0.0.1:47311`.
- Registers nine agent tools: `su_status`, `su_install_extension`, `su_ensure`, `su_run`, `su_eval`, `su_save`, `su_open`, `su_capture`, `su_stop`.
- Bundles the **DSH Bridge** SketchUp extension and installs/updates it automatically into SketchUp's `Plugins` folder.
- Bundles the metric **`su_kit`** modelling helpers (`box`, `box_f`, `cylinder`, `cyl_f`, `polygon_extrude`, materials, tags, cameras, captures, bounding-box checks, …) and the **`sketchup-modeling`** agent skill.
- Adds Chinese and English plugin-manager descriptions (`locale/zh.json`, `locale/en.json`), Chinese detail docs and an original staircase icon.
- Workspace-restricted paths by default; `su_save` / `su_capture` refuse silent overwrites; `su_ensure` does not silently reset an unrelated document.
- 1.0.4: `su_open` parks a recovery copy of a dirty active model before opening so SketchUp never blocks on its native save prompt; `su_capture` restores the pre-capture camera by default and accepts explicit perspective/orthographic camera parameters; `su_status` reports direct and recursive counts.

It is a modelling assistant, not a structural calculation, code-compliance or construction-drawing tool.

## Install

### Option A — DSH Plugins page from GitHub (Git required)

Add this install spec in the DSH **Plugins** page:

```text
github:ksmengtian/DSHSketchUp2023
```

or paste the repository URL:

```text
https://github.com/ksmengtian/DSHSketchUp2023
```

Enable **DSHSketchUp2023** after installation. If an older `dsh-su` bundle is installed in the same profile, remove/disable it first: both bundles register the same `su_*` tools and `sketchup-modeling` skill.

### Option B — offline release asset (no Git needed)

Download `dsh-sketchup-2023-1.0.4.tgz` from [Releases](https://github.com/ksmengtian/DSHSketchUp2023/releases), then pass its absolute local path to the DSH plugin installer.

### Requirements

- Windows 10/11
- SketchUp Pro **2023** (tested with 23.0.367; auto-detects the `zh-CN` template and common install paths)
- DeepSeek Harness `0.4.0-rc.1` (`engines.dsh: ^0.4.0-rc.1`)
- Node.js ≥ 22.12 (bundled with DSH Desktop)

## Quick start

Just ask the agent in chat, for example:

> Build a parametric straight steel-and-timber staircase in SketchUp: floor-to-floor height 3000 mm, 18 risers, going 280 mm, clear flight width 1200 mm, wood tread thickness 40 mm; 60 × 240 mm dark steel stringers on both sides; wood handrail 900 mm above the nosing line; top landing depth 1200 mm. Save the `.skp` and show a preview.

Typical tool flow: `su_status` → `su_ensure` → `su_run` (a workspace-relative Ruby task script) → `su_capture` + `read_image` → `su_save`. Use `su_open` for a safe reload; do not call `Sketchup.open_file` from `su_eval` while the active model is dirty.

`su_open` reloads the current file when `path` is omitted. On a dirty model it first parks a recovery copy under `%LOCALAPPDATA%\dsh-su\tmp\recovery\` and returns `recoveryPath`; `on_modified:"error"` refuses instead. `su_capture` restores the pre-capture view by default (`restore_view:true`) and accepts a metres-based camera, e.g. `{"eye_m":[3,-3,2],"target_m":[0.6,0.6,1],"perspective":true,"fov_deg":45}` or `{"eye_m":[0,0,5],"target_m":[0,0,0],"perspective":false,"ortho_height_m":6}`. A camera and `zoom:true` are mutually exclusive. `su_status.model` exposes both `counts_direct` and `counts_deep`.

To change parameters, just say e.g. “Change the floor height to 3300 mm, use 20 risers and a clear width of 1100 mm, keep the rest.” The bundled [parametric staircase example](examples/parametric-stair) exposes 16 parameters (`H`, `N`, `b`, `W`, …) in `tasks/straight_stair.rb`; copy `examples/parametric-stair` into your session workspace before calling `su_run` with `args`.

## Configuration

Defaults work without configuration. Override the row `dsh-sketchup-2023` in the DSH profile `cordis.patch.yml` if needed:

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

Full key list and Chinese documentation: [README.md](README.md).

## Limitations

- Only Windows + SketchUp Pro 2023 is verified; other SketchUp versions may work but are untested.
- The bridge listens only on `127.0.0.1:47311`, the communication port agreed between DSH and SketchUp. Connections do not require a username, password, or token; treat it as a local development tool for the same Windows user.
- One SketchUp instance per machine can own port `47311`.
- `su_ensure(fresh: true)` clears the active document; only use it deliberately.
- Reopening a dirty model through raw `Sketchup.open_file` blocks on SketchUp's native save prompt. Use `su_open` (default auto-recovery) or save first.
- Geometry only: no structural capacity, connection design or code-compliance verification.

## Development

```sh
npm test              # unit + manifest/metadata checks (no SketchUp needed)
npm run test:live     # real SketchUp integration test (launches and quits its own session)
npm run test:tools    # real tool-level e2e (safe open, camera restore, recursive counts)
npm run build-artifacts  # requires Python 3; writes .rbz + .zip + .tgz under dist/
```

When releasing a new version, update `package.json` `version`, `sketchup/dsh_su_bridge/VERSION`, `CHANGELOG.md`, then create a tagged GitHub Release.

## Credits

Based on [summersummer-liu/dsh-su](https://github.com/summersummer-liu/dsh-su) 0.1.1. Upstream code remains MIT-licensed (see [LICENSES/dsh-su-MIT.txt](LICENSES/dsh-su-MIT.txt)); ksmengtian's additions and modifications are under [MITNC-1.0](LICENSE), with scope explained in [NOTICE.md](NOTICE.md). DSHSketchUp2023 1.0.0: renamed bundle/brand, declared DSH 0.3.0-rc.4 compatibility, fixed the `su_ensure`/`su_stop` output schemas for DSH 0.3, added Chinese/English metadata and docs, original icon, Harness tags, tests, examples and release maintenance notes. 1.0.1: clarified the workspace-path and local-port description in the plugin description and README. 1.0.2: updated this project's license to MITNC-1.0 and retained the upstream MIT notice. 1.0.3: declared DSH 0.4.0-rc.1 compatibility and now reads the current Session working directory through `ctx.workingDirectory.get(session)` (with `session.header.cwd` as fallback). 1.0.4: added safe `su_open` auto-recovery for dirty models, capture camera/restore_view support, direct/recursive counts, timeout diagnostics, and e2e coverage. The internal `dsh_su_bridge` SketchUp extension, `su_*` tool names and `su_kit` kit are retained for drop-in compatibility.
