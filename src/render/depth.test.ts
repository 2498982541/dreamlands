import { expect, test } from 'vitest'
import { PerspectiveCamera, Plane, Vector3 } from 'three'
import { clipRange, configureCamera, fromDepth, nearPlane, viewDistance } from './depth.ts'
import { targetBytes } from './targets.ts'

test.each([true, false])('depth, water position, reflection and cascade endpoints (reversed %s)', reversed => {
  const camera = new PerspectiveCamera(50, 16/9)
  configureCamera(camera, reversed, 0)
  const { near, far, projectionMatrix, projectionMatrixInverse } = camera
  const [start,end] = clipRange(reversed)
  const plane = new Plane(new Vector3(0,1,0), -0.1)
  for (const d of [1,1000,16000,60000]) {
    const p = new Vector3(0,.11,-d)
    const ndc = p.clone().applyMatrix4(projectionMatrix)
    const depth = reversed ? ndc.z : (ndc.z+1)/2
    const distance = viewDistance(depth,near,far,reversed)
    expect(distance/d).toBeCloseTo(1,9)
    const floatDistance = viewDistance(Math.fround(depth), near, far, reversed)
    expect(Math.abs(floatDistance/d-1)).toBeLessThan(reversed ? 1e-7 : .003)
    const water = fromDepth(camera, (ndc.x+1)/2, (ndc.y+1)/2, depth)
    expect(water.distanceTo(p)).toBeLessThan(.00001)
    expect(plane.distanceToPoint(water)).toBeCloseTo(.01)
    const mirrored = fromDepth(camera, .5, (1-ndc.y)/2, depth)
    expect(plane.distanceToPoint(mirrored)).toBeLessThan(0)
  }
  for (const [z,d] of [[start, near], [end, far]]) {
    expect(new Vector3(1,1,z).applyMatrix4(projectionMatrixInverse).z).toBeCloseTo(-d,5)
  }
  expect(nearPlane(reversed,3000)).toBe(reversed ? .2 : 3)
})

test('1440p target storage includes both float depth textures and MSAA', () => {
  const { visibility, colour } = targetBytes(2560*1440,4)
  expect(visibility + colour).toBe(324403200)
})
