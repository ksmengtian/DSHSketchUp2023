// End-to-end test of the actual plugin tools (not just the bridge client):
//   su_status -> su_ensure -> su_run -> su_save -> su_capture (camera restore)
//   -> deep counts -> su_open (guarded dirty open + recovery) -> su_status -> su_stop
// Safety: refuses to run while any bridge is answering (never touches a user's
// live document) and uses its own launched SketchUp instance.
//
// Requirements: SketchUp installed (auto-detected or SU_EXE/SU_TEMPLATE set).
// Run with: node test/tools-e2e.mjs
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, readFile, rm, stat } from 'node:fs/promises'
import { join } from 'node:path'

import { makeHarness, execContext, PKG } from './harness.mjs'
import { SuBridgeClient } from '../lib/su-bridge.js'
import { detectSketchUpExecutable, detectTemplatePath } from '../lib/sketchup-extension.js'

const TMP = join(PKG, 'test', 'tmp')
const SKP = join(TMP, 'tools-e2e.skp')
const PNG = join(TMP, 'tools-e2e.png')
const CAMERA_PNG = join(TMP, 'tools-e2e-camera.png')
const ORTHO_PNG = join(TMP, 'tools-e2e-ortho.png')
const SCRIPT = 'test/fixtures/smoke.rb' // relative to the workspace root (repo checkout)

const step = (message) => console.log(`[e2e] ${message}`)
const near = (a, b, tolerance = 0.01) => Math.abs(a - b) <= tolerance
const cameraText = (c) => c.eye.map((v) => v * 0.0254) // runtime values are inches

if (!detectSketchUpExecutable()) {
  throw new Error('SketchUp executable not found; install SketchUp or set SU_EXE')
}
const probe = new SuBridgeClient({ port: Number(process.env.SU_PORT || 47311) })
if (await probe.alive(2000)) {
  throw new Error("a bridge is already running; refusing to reset a user's live document")
}

await mkdir(TMP, { recursive: true })
for (const file of [SKP, PNG, CAMERA_PNG, ORTHO_PNG]) await rm(file, { force: true })
const { tools, cleanup } = await makeHarness()
const exec = execContext()

const evaluate = async (code) => (await tools.get('su_eval').execute({ code }, exec)).result
const cameraState = async () => evaluate(`
  v = Sketchup.active_model.active_view
  c = v.camera
  $dsh_result = {
    'eye' => c.eye.to_a, 'target' => c.target.to_a, 'up' => c.up.to_a,
    'perspective' => c.perspective?, 'fov' => c.fov, 'height' => c.height,
    'aspect_ratio' => c.aspect_ratio
  }
`)
const cameraMatches = (before, after, tolerance = 0.02) => {
  assert.equal(after.perspective, before.perspective, 'perspective mode restored')
  for (const key of ['eye', 'target', 'up']) {
    for (let i = 0; i < 3; i += 1) assert.ok(near(before[key][i], after[key][i], tolerance), `${key}[${i}] restored`)
  }
  assert.ok(near(before.fov, after.fov, 0.02), 'fov restored')
  assert.ok(near(before.height, after.height, tolerance), 'camera height restored')
  assert.ok(near(before.aspect_ratio, after.aspect_ratio, 0.001), 'aspect ratio restored')
}

try {
  step('01 su_status before — expect unavailable')
  const statusBefore = await tools.get('su_status').execute({}, exec)
  assert.equal(statusBefore.available, false)
  assert.equal(typeof statusBefore.hint, 'string')

  step('02 su_ensure — install extension + launch SketchUp + wait for bridge')
  const ensured = await tools.get('su_ensure').execute({}, exec)
  assert.equal(ensured.reused, false)
  assert.ok(ensured.launched?.pid)
  assert.equal(ensured.info.has_model, true)
  assert.equal(ensured.setup?.length_unit, 4)
  assert.equal(ensured.extension.upToDate, true)
  assert.equal(ensured.extension.installedVersion, '1.0.4')
  assert.equal(typeof ensured.note, 'string')
  step(`   launched pid=${ensured.launched.pid}`)

  step('03 su_run — smoke script inside SketchUp')
  const run = await tools.get('su_run').execute({ script: SCRIPT, args: { demo: 'e2e' } }, exec)
  assert.equal(run.result?.kit, true)
  assert.equal(run.result?.counts?.faces, 6)
  assert.equal(run.result?.bbox_m?.size?.[2], 2)

  step('04 su_run path restriction')
  await assert.rejects(
    () => tools.get('su_run').execute({ script: 'C:\\Windows\\win.ini' }, exec),
    /workspace|does not exist/u,
  )

  step('05 su_save + no-overwrite guard')
  const saved = await tools.get('su_save').execute({ output_path: 'test/tmp/tools-e2e.skp' }, exec)
  assert.equal(saved.saved, true)
  assert.equal(saved.path, SKP)
  assert.ok(saved.bytes > 5_000)
  await assert.rejects(
    () => tools.get('su_save').execute({ output_path: 'test/tmp/tools-e2e.skp' }, exec),
    /already exists/u,
  )

  step('06 camera setup + su_capture restore/view tests')
  await evaluate(`
    m = Sketchup.active_model
    m.active_view.camera = Sketchup::Camera.new([4.m, -4.m, 3.m], [0.6.m, 0.6.m, 1.m], [0, 0, 1], true, 35.0)
    m.active_view.refresh
    $dsh_result = { 'ok' => true }
  `)
  const baseCamera = await cameraState()
  assert.ok(Math.max(...cameraText(baseCamera).map(Math.abs)) > 0, 'camera snapshot exists')

  const captured = await tools.get('su_capture').execute(
    { output_path: 'test/tmp/tools-e2e.png', width: 1024, height: 768 },
    exec,
  )
  assert.equal(captured.imagePath, PNG)
  assert.ok(captured.bytes > 5_000)
  assert.equal(captured.zoomed, true)
  assert.equal(captured.cameraApplied, false)
  assert.equal(captured.viewRestored, true)
  cameraMatches(baseCamera, await cameraState(), 0.03)

  const cameraSpec = {
    eye_m: [3.2, -3.2, 2.6],
    target_m: [0.6, 0.6, 1.0],
    up: [0, 0, 1],
    perspective: true,
    fov_deg: 40,
  }
  const withCamera = await tools.get('su_capture').execute(
    { output_path: 'test/tmp/tools-e2e-camera.png', width: 1024, height: 768, camera: cameraSpec },
    exec,
  )
  assert.equal(withCamera.zoomed, false)
  assert.equal(withCamera.cameraApplied, true)
  assert.equal(withCamera.viewRestored, true)
  assert.ok(withCamera.bytes > 5_000)
  cameraMatches(baseCamera, await cameraState(), 0.03)

  await assert.rejects(
    () => tools.get('su_capture').execute(
      { output_path: 'test/tmp/tools-e2e-bad.png', camera: cameraSpec, zoom: true },
      exec,
    ),
    /camera cannot be combined with zoom=true/u,
  )

  const orthoCamera = {
    eye_m: [3.2, -3.2, 2.6],
    target_m: [0.6, 0.6, 1.0],
    up: [0, 0, 1],
    perspective: false,
    ortho_height_m: 3,
  }
  const withOrtho = await tools.get('su_capture').execute(
    { output_path: 'test/tmp/tools-e2e-ortho.png', width: 1024, height: 768, camera: orthoCamera, restore_view: false },
    exec,
  )
  assert.equal(withOrtho.cameraApplied, true)
  assert.equal(withOrtho.viewRestored, false)
  const orthoState = await cameraState()
  assert.equal(orthoState.perspective, false, 'orthographic camera applied')
  assert.ok(near(orthoState.height * 0.0254, 3, 0.01), 'orthographic height applied')
  assert.equal(orthoState.aspect_ratio, 1024 / 768)

  // Put the test model back into a clean named perspective view for the remaining checks.
  await evaluate(`
    m = Sketchup.active_model
    m.active_view.camera = Sketchup::Camera.new([4.m, -4.m, 3.m], [0.6.m, 0.6.m, 1.m], [0, 0, 1], true, 35.0)
    m.active_view.refresh
    $dsh_result = { 'ok' => true }
  `)

  step('07 su_status direct vs deep counts (nested group)')
  const statusBeforeNested = await tools.get('su_status').execute({}, exec)
  const nested = await evaluate(`
    m = Sketchup.active_model
    outer = m.entities.add_group
    outer.name = 'E2E-Outer-QA'
    inner = outer.entities.add_group
    inner.name = 'E2E-Nested-QA'
    $dsh_result = { 'outer' => outer.name, 'inner' => inner.name }
  `)
  assert.equal(nested.outer, 'E2E-Outer-QA')
  assert.equal(nested.inner, 'E2E-Nested-QA')
  const statusDeep = await tools.get('su_status').execute({}, exec)
  assert.equal(statusDeep.model.counts_direct.groups, statusBeforeNested.model.counts_direct.groups + 1, 'direct counts stays top-level')
  assert.equal(statusDeep.model.counts_deep.groups, statusBeforeNested.model.counts_deep.groups + 2, 'deep counts includes nested group')
  assert.equal(statusDeep.model.groups, statusDeep.model.counts_direct.groups, 'legacy groups stays top-level')
  assert.equal(statusDeep.model.counts_deep.faces, statusDeep.model.counts_direct.faces)
  step(`   direct.groups=${statusDeep.model.counts_direct.groups} deep.groups=${statusDeep.model.counts_deep.groups}`)

  step('08 su_open — dirty-model guard, auto-recovery, clean reload')
  await assert.rejects(
    () => tools.get('su_open').execute({ on_modified: 'error' }, exec),
    /unsaved changes/u,
  )
  const opened = await tools.get('su_open').execute({ on_modified: 'autosave' }, exec)
  assert.equal(opened.opened, true)
  assert.equal(opened.modifiedBefore, true)
  assert.equal(opened.modified, false)
  assert.equal(opened.reloaded, true)
  assert.equal(opened.onModified, 'autosave')
  assert.equal(typeof opened.recoveryPath, 'string')
  assert.ok(existsSync(opened.recoveryPath), 'recovery SKP exists')
  assert.ok((await stat(opened.recoveryPath)).size > 5_000, 'recovery SKP is not empty')
  await readFile(opened.recoveryPath)
  await rm(opened.recoveryPath, { force: true })

  const afterOpen = await tools.get('su_status').execute({}, exec)
  assert.equal(afterOpen.model.modified, false)
  assert.equal(afterOpen.model.path, SKP)
  assert.equal(
    afterOpen.model.counts_deep.groups,
    statusBeforeNested.model.counts_deep.groups,
    'reload returned to the saved model without the unsaved nested group',
  )

  const cleanReload = await tools.get('su_open').execute({}, exec)
  assert.equal(cleanReload.opened, true)
  assert.equal(cleanReload.modifiedBefore, false)
  assert.equal(cleanReload.reloaded, true)
  assert.equal(cleanReload.recoveryPath, null)

  await assert.rejects(
    () => tools.get('su_open').execute({ path: 'C:\\Windows\\win.ini' }, exec),
    /workspace|\.skp/u,
  )

  step('09 su_status after clean reload — expect available')
  const statusDuring = await tools.get('su_status').execute({}, exec)
  assert.equal(statusDuring.available, true)
  assert.equal(statusDuring.model?.title, 'tools-e2e') // saving renames the document
  assert.equal(statusDuring.model?.modified, false)

  step('10 su_stop — quit the test instance')
  const stopped = await tools.get('su_stop').execute({ wait_ms: 30000 })
  assert.equal(stopped.closed, true)

  const skpInfo = await stat(SKP)
  const pngInfo = await stat(PNG)
  await readFile(PNG)
  await readFile(CAMERA_PNG)
  await readFile(ORTHO_PNG)

  console.log(JSON.stringify({
    ok: true,
    ensured: {
      pid: ensured.launched.pid,
      note: ensured.note,
      existingProcesses: ensured.existingProcesses.map((entry) => entry.pid),
      extension: ensured.extension.installedVersion,
    },
    run: { faces: run.result.counts.faces, bbox: run.result.bbox_m.size, elapsedMs: run.elapsedMs },
    saved: { path: SKP, bytes: skpInfo.size },
    captured: { path: PNG, bytes: pngInfo.size, viewRestored: captured.viewRestored },
    camera: { file: CAMERA_PNG, applied: withCamera.cameraApplied, viewRestored: withCamera.viewRestored },
    ortho: { file: ORTHO_PNG, heightM: orthoState.height * 0.0254, restoreView: false },
    deepCounts: { direct: statusDeep.model.counts_direct, deep: statusDeep.model.counts_deep },
    safeOpen: { modifiedBefore: opened.modifiedBefore, recoveryUsed: opened.recoveryPath !== null, cleanReload: cleanReload.reloaded },
    statusDuring: { available: statusDuring.available, model: statusDuring.model.title, modified: statusDuring.model.modified },
    stopped,
  }, null, 2))
} finally {
  // Never leave a test SketchUp instance behind, even when an assertion fails.
  try {
    if (await probe.alive(1500)) await tools.get('su_stop').execute({ wait_ms: 30000 })
  } catch {
    // ignore cleanup failures
  }
  await cleanup()
}

export { existsSync, detectTemplatePath }
