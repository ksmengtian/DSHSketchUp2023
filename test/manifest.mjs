// Manifest / metadata test for DSHSketchUp2023. No SketchUp needed.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const readJson = (rel) => JSON.parse(readFileSync(join(ROOT, rel), 'utf8'))
const pkg = readJson('package.json')

// Package identity and Harness compatibility.
assert.equal(pkg.name, 'dsh-sketchup-2023')
assert.equal(pkg.version, '1.0.4')
assert.equal(pkg.engines?.dsh, '^0.4.0-rc.1')
assert.equal(pkg.engines?.node, '>=22.12.0')
assert.equal(pkg.peerDependencies?.['@deepseek-ai/dsh-tools'], '^0.4.0-rc.1')
assert.equal(pkg.peerDependencies?.['@deepseek-ai/schemastery'], '^3.21.0')
assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml')
assert.ok(existsSync(join(ROOT, 'cordis.patch.yml')))
for (const keyword of ['dsh-plugin', 'deepseek-harness', 'dsh', 'harness', 'sketchup', 'sketchup-2023', 'parametric-design']) {
  assert.ok(pkg.keywords.includes(keyword), `missing keyword ${keyword}`)
}
assert.equal(pkg.repository?.url, 'git+https://github.com/ksmengtian/DSHSketchUp2023.git')
assert.equal(pkg.license, 'SEE LICENSE IN LICENSE')
assert.ok(readFileSync(join(ROOT, 'CHANGELOG.md'), 'utf8').includes('## 1.0.4'), 'changelog has 1.0.4 section')

// Exports used by DSH to display metadata, details, icon and patch without loading runtime code.
assert.equal(pkg.exports['.'], './index.js')
assert.equal(pkg.exports['./locale/*.json'], './locale/*.json')
assert.equal(pkg.exports['./icon'], './icon.svg')
assert.equal(pkg.exports['./cordis.patch.yml'], './cordis.patch.yml')
for (const entry of ['index.js', 'cordis.patch.yml', 'locale', 'icon.svg', 'docs', 'lib', 'sketchup', 'skills', 'README.md', 'CHANGELOG.md', 'LICENSE', 'LICENSES', 'NOTICE.md']) {
  assert.ok(pkg.files.includes(entry), `files missing ${entry}`)
}

// License: MITNC-1.0 for this project's changes; upstream dsh-su MIT notice retained.
const licenseText = readFileSync(join(ROOT, 'LICENSE'), 'utf8')
assert.match(licenseText, /^MIT \+ NO CLAUDE License \(MITNC-1\.0\)/)
assert.ok(licenseText.includes('SPDX-License-Identifier: LicenseRef-MITNC-1.0'))
assert.ok(licenseText.includes('Copyright (c) 2026 ksmengtian'))
assert.ok(licenseText.includes('NO CLAUDE EXCLUSION'))
const upstreamLicense = readFileSync(join(ROOT, 'LICENSES', 'dsh-su-MIT.txt'), 'utf8')
assert.match(upstreamLicense, /^MIT License/)
assert.ok(upstreamLicense.includes('Copyright (c) 2026 dsh-su contributors'))
assert.ok(existsSync(join(ROOT, 'NOTICE.md')))

// Chinese and English display metadata + a one-image detail document each.
for (const lang of ['zh', 'en']) {
  const locale = readJson(`locale/${lang}.json`)
  assert.equal(locale.meta?.title, 'DSHSketchUp2023')
  assert.ok(locale.meta.description.includes('SketchUp 2023'))
  assert.ok(locale.meta.description.includes('0.4.0-rc.1'))
  assert.ok(locale.meta.description.length > 80)
  const detailRel = locale.meta.detail
  assert.match(detailRel, /^docs\/DETAIL(\.zh)?\.md$/)
  const detail = readFileSync(join(ROOT, detailRel), 'utf8').trim().split(/\r?\n/)
  assert.equal(detail.length, 1, `${detailRel} must contain exactly one image line`)
  const m = /^!\[[^\]]+\]\(([^)]+)\)$/u.exec(detail[0])
  assert.ok(m, `${detailRel} must be a Markdown image line`)
  const img = join(ROOT, 'docs', m[1])
  assert.ok(existsSync(img) && statSync(img).size > 0, `missing detail image ${img}`)
}
assert.ok(readJson('locale/zh.json').meta.description.includes('中文') || /[\u4e00-\u9fff]/u.test(readJson('locale/zh.json').meta.description))

// Original icon: 36x36 SVG, self-contained, no text or scripts.
const iconText = readFileSync(join(ROOT, 'icon.svg'), 'utf8')
assert.ok(statSync(join(ROOT, 'icon.svg')).size <= 256 * 1024)
assert.match(iconText, /<svg[^>]*\bwidth="36"[^>]*\bheight="36"[^>]*\bviewBox="0 0 36 36"/)
for (const banned of ['<script', '<text', 'onload=', 'onclick=', '<foreignObject', '<style', '<image']) {
  assert.ok(!iconText.includes(banned), `icon contains ${banned}`)
}

// The bundled SketchUp extension version tracks the plugin version.
assert.equal(readFileSync(join(ROOT, 'sketchup', 'dsh_su_bridge', 'VERSION'), 'utf8').trim(), pkg.version)

// Patch targets the new package name / row id and carries the tested defaults.
const patch = readFileSync(join(ROOT, 'cordis.patch.yml'), 'utf8')
assert.match(patch, /^\s*- id: dsh-sketchup-2023$/m)
assert.match(patch, /^\s*name: dsh-sketchup-2023$/m)
assert.ok(!/^\s*name: dsh-su$/m.test(patch))
for (const key of ['host', 'port', 'timeoutMs', 'launchTimeoutMs', 'maxOutputChars', 'restrictToWorkspace', 'autoInstallExtension', 'registerSkill']) {
  assert.ok(new RegExp(`^\\s+${key}:`, 'm').test(patch), `patch missing ${key}`)
}

console.log(JSON.stringify({
  ok: true,
  package: pkg.name,
  version: pkg.version,
  dsh: pkg.engines.dsh,
  title: readJson('locale/zh.json').meta.title,
  keywords: pkg.keywords.length,
  icon: 'icon.svg',
}, null, 2))
