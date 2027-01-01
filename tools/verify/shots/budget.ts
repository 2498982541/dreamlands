import assert from 'node:assert/strict'
import { uploadLimit } from '../../../src/core/assets.ts'
import { cpuLimit } from './cpu.ts'
import type { inspect } from './diagnostics.ts'

export type Report = Awaited<ReturnType<typeof inspect>>

export function limits(report: Report, assetBytes: number) {
  const { budget, hero, overdraw } = report
  const frames = [...report.streaming,budget]
  return {
    triangles: [Math.max(...frames.map(f => f.triangles)), 2_500_000],
    calls: [Math.max(...frames.map(f => f.calls)), 800],
    reflectionTriangles: [Math.max(...frames.map(f => f.passes.reflection?.triangles ?? 0)), 150_000],
    reflectionCalls: [Math.max(...frames.map(f => f.passes.reflection?.calls ?? 0)), 120],
    targets: [report.peakTargets, 800_000_000],
    gpu: [report.peak, 1_400_000_000],
    opaque: [overdraw.opaque, 2.5],
    transparent: [overdraw.transparent, 1.5],
    cpuMs: [Math.max(...frames.map(f=>f.cpuMs)), cpuLimit],
    upload: [Math.max(...frames.map(f => f.uploaded)), uploadLimit],
    gpuUpload: [Math.max(...report.transfers.map(t => t.buffers+t.textures)), uploadLimit],
    hero: [hero, 150_000],
    assets: [assetBytes, 2_000_000_000],
  }
}

export function verifyProbe({ gpu, reversed, samples, results, error }: NonNullable<Report['probe']>) {
  assert.match(gpu,/SwiftShader/)
  assert.ok(reversed)
  assert.equal(error,0)
  assert.ok(samples.D32F.includes(4) && samples.RGBA16F.includes(4))
  for (const { d, pixels } of results) {
    assert.deepEqual(pixels.slice(0,3), [0xfedc,0xba98,d])
    assert.deepEqual(pixels.slice(4,12), [-.5,.25,.75,-1,2.5,.125,.75,1])
    assert.equal(pixels[12], pixels[13])
    for (const i of [3,14,15]) assert.ok(Math.abs(pixels[i]/d-1) < 1e-6, JSON.stringify(pixels))
  }
  console.log('SwiftShader MRT, MSAA resolve, D32F readback passed', samples)
}
