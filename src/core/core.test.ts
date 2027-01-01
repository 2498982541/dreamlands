import { expect, test, vi } from 'vitest'
import { DreamClock } from './clock.ts'
import { field, fieldUV, frameToLocal, frameToMap, localToFrame, mapToFrame, relativeTo } from './coordinates.ts'
import { routeLength, sampleRoute, type RouteDef } from './routes.ts'
import type { Pose } from './frames.ts'
import { random } from './random.ts'
import { load, newGame, save } from './save.ts'
import world from '../../docs/world/locations.json' with { type: 'json' }

test('both maps round trip all mapped positions, including the sea beyond the chart', () => {
  for (const { layer, u, v, id } of world.locations) {
    if (layer !== 'surface' && layer !== 'underworld') continue
    const p = mapToFrame(layer, u!, v!)
    const [s,t] = frameToMap(layer,p)
    expect(s).toBeCloseTo(u!, 12)
    expect(t).toBeCloseTo(v!, 12)
    if (id === 'mhor') expect(p[0]).toBeCloseTo(16960)
    if (id === 'basalt-pillars') expect(p[0]).toBeCloseTo(-17280)
    for (const uv of fieldUV(p[0],p[2])) {
      expect(uv).toBeGreaterThan(0)
      expect(uv).toBeLessThan(1)
    }
  }
  expect(fieldUV(-20476,-14332)).toEqual([.5/field.width,.5/field.height])
  expect(mapToFrame('underworld',0,0)).toEqual([-5160,0,-3660])
})

test('site rotations and camera rebasing preserve submillimetre offsets', () => {
  const site = { origin: mapToFrame('surface',1.03,.5911), yaw: 1.317 }
  const point = [1.23456789,2.3,-.00002] as const
  const placed = localToFrame(site,point)
  frameToLocal(site,placed).forEach((value,i) => expect(value).toBeCloseTo(point[i],10))
  expect(relativeTo(placed,[placed[0]+.0001,0,0])[0]).toBeCloseTo(-.0001,10)
})

test('dream time, strict next waits and full moons across months', () => {
  const clock = new DreamClock(6)
  clock.step(48*60)
  expect(clock.hours).toBe(30)
  clock.wait('dusk')
  expect(clock.hours).toBe(42)
  clock.wait('dawn')
  expect(clock.hours).toBe(54)
  clock.wait('dawn')
  expect(clock.hours).toBe(78)
  clock.wait('fullMoon')
  expect(clock.phase).toBe(.5)
  expect(clock.hour).toBe(0)
  clock.wait('fullMoon')
  expect(clock.hours).toBe(42*24)
  expect(clock.phase).toBe(.5)
})

test('per-id streams repeat independently of build order', () => {
  const draw = (id: string) => Array.from({ length: 10 }, random(id))
  const a = draw('sentinels/3')
  expect(draw('sentinels/2')).not.toEqual(a)
  expect(draw('sentinels/3')).toEqual(a)
})

test('save round trip keeps the three discovery sets separate', () => {
  const state = newGame('moon', { position: [1,2,3], forward: [1,0,0], up: [0,1,0] })
  state.hours = 567
  state.settings = { language: 'en', quality: 'low', travel: { free: true },
    narration: { voice: false, text: true, automatic: false } }
  state.visited.add('bronze-gate')
  state.heard.add('celephais-gate')
  for (let i = 2; i <= 23; i++) state.scenes.add(i)
  const data = new Map<string,string>()
  vi.stubGlobal('localStorage', { setItem: data.set.bind(data), getItem: data.get.bind(data) })
  save(state)
  const restored = load()!
  vi.unstubAllGlobals()
  expect(restored).toEqual(state)
})

test('the last route sample is exactly the final segment endpoint', () => {
  const entry: Pose = { position: [0,0,0], forward: [1,0,0], up: [0,1,0] }
  const sample = (x: number): Pose => ({ ...entry, position: [x,0,0] })
  const from = { frame: 'surface', site: 'port', name: 'pier' } as const
  const route: RouteDef = {
    id: 'crossing', from, to: { ...from, site: 'island' }, reversible: false,
    mode: 'aboard', preload: [], canEnter: () => true,
    segments: [1234.5,43.2].map(length => ({ frame: 'surface', entry, exit: sample(length), length, sample })),
  }
  expect(sampleRoute(route,routeLength(route)).position).toEqual([43.2,0,0])
})
