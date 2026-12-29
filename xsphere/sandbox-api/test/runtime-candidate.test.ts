import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parse } from 'yaml'
import { RESTORE_ANNOTATION } from '../src/checkpoint/model'

const root = resolve(import.meta.dir, '../..')
const read = (path: string) => readFileSync(resolve(root, path), 'utf8')
const candidate = JSON.parse(read('runtime/candidate.json'))

test('the candidate keeps upstream archives distinct from downstream builds', () => {
  expect(candidate.status).toBe('source-only')
  expect(candidate.filesSha256).toBeUndefined()
  expect(candidate.upstreamTag).toBe('release-20261229.0')
  expect(candidate.commit).toMatch(/^[a-f0-9]{40}$/)
  expect(candidate.upstreamCommit).toMatch(/^[a-f0-9]{40}$/)
  expect(candidate.commit).not.toBe(candidate.upstreamCommit)
  for (const hash of [candidate.shimRestorePatchSHA256, candidate.arm64PacPatchSHA256]) {
    expect(hash).toMatch(/^[a-f0-9]{64}$/)
  }
  const archives = candidate.upstreamArchiveSha512
  for (const platform of ['linux/amd64', 'linux/arm64']) {
    expect(archives[platform]).toMatch(/^[a-f0-9]{128}$/)
  }
  expect(archives['linux/amd64']).not.toBe(archives['linux/arm64'])
})

test('the restore hook matches the API and can be selected without changing the K3s default', () => {
  const current = JSON.parse(read('release.json')).gvisor
  const profile = parse(read('deploy/values-k3s.example.yaml'))
  expect(profile.runtime.runtimeClassName).toBe(current.runtimeClassName)
  expect(candidate.runtimeClassName).not.toBe(current.runtimeClassName)
  expect(candidate.restoreAnnotation).toBe(RESTORE_ANNOTATION)
  expect(read('deploy/chart/templates/runtime.yaml')).toContain(candidate.restoreAnnotation)
})
