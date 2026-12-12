#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = process.cwd()
const mapPath = resolve(root, 'tests/e2e-impact-map.json')
const map = JSON.parse(readFileSync(mapPath, 'utf8'))

function globRegex(glob) {
  let source = ''
  for (let i = 0; i < glob.length; i += 1) {
    const char = glob[i]
    if (char === '*' && glob[i + 1] === '*') {
      i += 1
      if (glob[i + 1] === '/') {
        i += 1
        source += '(?:.*/)?'
      } else {
        source += '.*'
      }
    } else if (char === '*') source += '[^/]*'
    else if (char === '?') source += '[^/]'
    else source += char.replace(/[|\\{}()[\]^$+?.]/g, '\\$&')
  }
  return new RegExp(`^${source}$`)
}

export function selectImpactSpecs(changedPaths, impactMap) {
  if (impactMap.version !== 1 || !Array.isArray(impactMap.categories) || !impactMap.specs || !Array.isArray(impactMap.changes)) {
    return { mode: 'full', reason: 'impact map is missing or invalid', specs: Object.keys(impactMap.specs ?? {}).sort() }
  }

  const validCategories = new Set(impactMap.categories)
  const tagSet = new Set()
  let unknown = null
  for (const path of changedPaths) {
    const matchingRules = impactMap.changes.filter(rule => rule.paths?.some(pattern => globRegex(pattern).test(path)))
    const mappedRule = matchingRules.find(rule => rule.categories?.every(tag => validCategories.has(tag)))
    if (!mappedRule) {
      unknown = path
      break
    }
    for (const tag of mappedRule.categories) tagSet.add(tag)
  }

  if (unknown || tagSet.size === 0) {
    return { mode: 'full', reason: unknown ? `no valid impact rule for ${unknown}` : 'no changed paths supplied', specs: Object.keys(impactMap.specs).sort() }
  }

  const specs = Object.entries(impactMap.specs)
    .filter(([, tags]) => !Array.isArray(tags) || tags.some(tag => !validCategories.has(tag)))
    .map(([spec]) => spec)
  if (specs.length > 0) return { mode: 'full', reason: `invalid category metadata in ${specs.join(', ')}`, specs: Object.keys(impactMap.specs).sort() }

  const selected = Object.entries(impactMap.specs)
    .filter(([, tags]) => tags.some(tag => tagSet.has(tag)))
    .map(([spec]) => spec)
    .sort()
  if (selected.length === 0) {
    return { mode: 'full', reason: 'mapped changes selected no E2E specs', specs: Object.keys(impactMap.specs).sort() }
  }
  return { mode: 'focused', reason: `matched categories: ${[...tagSet].sort().join(', ')}`, specs: selected }
}

function getArg(name) {
  const index = process.argv.indexOf(name)
  return index < 0 ? undefined : process.argv[index + 1]
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
  const base = getArg('--base')
  const listOnly = process.argv.includes('--list')
  if (!base) {
    console.error('Usage: pnpm run test:e2e:impact -- --base <git-ref> [--list]')
    process.exit(2)
  }

  const diff = spawnSync('git', ['diff', '--name-only', `${base}...HEAD`], { cwd: root, encoding: 'utf8' })
  if (diff.status !== 0) {
    console.warn(`Could not compare ${base}...HEAD; running the full E2E suite for safety.`)
    process.exit(spawnSync(process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm', ['test:e2e'], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' }).status ?? 1)
  }

  const changedPaths = diff.stdout.split(/\r?\n/).filter(Boolean)
  const selection = selectImpactSpecs(changedPaths, map)
  console.log(`${selection.mode === 'full' ? 'FULL E2E' : 'Focused E2E'}: ${selection.reason}`)
  console.log(selection.specs.join('\n'))
  if (listOnly) process.exit(0)

  const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'
  const args = ['exec', 'playwright', 'test', ...selection.specs]
  const run = spawnSync(pnpm, args, { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' })
  process.exit(run.status ?? 1)
}
