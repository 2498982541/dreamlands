// The client's card gives a material sixteen texture units. Every place is visited in the game at a
// small size in SwiftShader, and the samplers of every program linked on the way are counted. Never on
// the card itself: the whole tour in several pages at once hung its driver.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { localToFrame } from '../../../src/core/coordinates.ts'
import type { FrameId, Vec3 } from '../../../src/core/frames.ts'
import { readSite, siteIds } from '../../bake/sites.ts'
import { scratch } from '../../node/bundle.ts'
import { browserCheck } from '../browser.ts'

const units = 16
interface Stop { site: string; frame: FrameId; eye: Vec3; target: Vec3; hours: number }

// Three releases a program nobody uses any more. It is kept, to be read at the end.
function hook() {
  const P = WebGL2RenderingContext.prototype, link = P.linkProgram, linked: object[] = []
  ;(window as any).__LINKED__ = linked
  P.linkProgram = function(program) { linked.push({ program, gl: this, at: (window as any).__AT__ ?? 'start' }); link.call(this, program) }
  P.deleteProgram = () => {}
}

async function visit(stops: Stop[]) {
  const { game, draw, state, events } = window.dreamlands
  const { sim, stream, chase } = game!
  window.requestAnimationFrame = () => 0
  let clock: { hours: number } | undefined
  events.on('tick', e => clock = e.clock)
  const late: string[] = []
  for (const s of stops) {
    (window as any).__AT__ = s.site
    const [x, y, z] = s.target, [u, v, w] = s.eye
    sim.frame = s.frame
    sim.mode = 'free'
    sim.position.set(...s.eye)
    sim.yaw = Math.atan2(u - x, w - z)
    sim.pitch = Math.atan2(y - v, Math.hypot(x - u, z - w))
    state.frame = s.frame
    game!.reset()
    for (let i = 0; i < 90; i++) chase.step(sim, true)
    draw(0)
    if (clock) clock.hours = s.hours
    const until = performance.now() + 120_000
    let quiet = 0
    while (quiet < 5) {
      if (performance.now() > until) { late.push(s.site); break }
      await new Promise(done => setTimeout(done, 40))
      draw(0)
      quiet = stream.entries.some(e => e.stream.pending) ? 0 : quiet + 1
    }
  }
  return late
}

function count() {
  const gl = (window as any).__LINKED__[0].gl as WebGL2RenderingContext
  const samplers = new Set([gl.SAMPLER_2D, gl.SAMPLER_3D, gl.SAMPLER_CUBE, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_2D_ARRAY,
    gl.SAMPLER_2D_ARRAY_SHADOW, gl.SAMPLER_CUBE_SHADOW, gl.INT_SAMPLER_2D, gl.INT_SAMPLER_3D, gl.INT_SAMPLER_CUBE,
    gl.INT_SAMPLER_2D_ARRAY, gl.UNSIGNED_INT_SAMPLER_2D, gl.UNSIGNED_INT_SAMPLER_3D, gl.UNSIGNED_INT_SAMPLER_CUBE,
    gl.UNSIGNED_INT_SAMPLER_2D_ARRAY])
  return ((window as any).__LINKED__ as { program: WebGLProgram; at: string }[]).map(({ program, at }) => {
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return { at, failed: gl.getProgramInfoLog(program), units: 0, names: [] }
    const names: string[] = []
    let units = 0
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      const u = gl.getActiveUniform(program, i)!
      if (!samplers.has(u.type as 35678)) continue
      names.push(u.size > 1 ? u.name.replace('[0]', '×' + u.size) : u.name)
      units += u.size
    }
    return { at, units, names }
  })
}

const stops: Stop[] = []
for (const site of await Promise.all(siteIds.filter(s => !s.startsWith('_')).map(readSite))) {
  // The sunken city shows itself under a full moon only.
  const hours = site.id === 'sunken-city' ? 336 : 12
  const own = site.views.map(v => ({ eye: localToFrame(site, v.eye), target: localToFrame(site, v.target) }))
  // Far views bring the distant levels, a stand beside an anchor the near ones.
  const anchor = Object.values(site.anchors)[0]
  if (anchor) {
    const [x, y, z] = localToFrame(site, anchor.position)
    own.push({ eye: [x, y + 4, z + 9], target: [x, y + 2, z] })
  }
  for (const view of own) stops.push({ site: site.id, frame: site.frame, hours, ...view })
}
const only = process.argv.slice(2)
const chosen = only.length ? stops.filter(s => only.includes(s.site)) : stops

const programs = new Map<string, { units: number; names: string[]; at: string[] }>()
const failures: string[] = []
await browserCheck(async (page, url) => {
  page.on('console', m => { if (m.text().includes('texture units')) failures.push(m.text().slice(0, 400)) })
  await page.addInitScript(hook)
  // A new page now and then gives the memory of the places behind back.
  for (let i = 0; i < chosen.length; i += 70) {
    const group = chosen.slice(i, i + 70)
    await page.goto(url + '?tier=high&w=160&h=90')
    await page.waitForFunction(() => window.__READY__, null, { timeout: 900_000 })
    await page.keyboard.press('Enter')
    const late = await page.evaluate(visit, group)
    if (late.length) console.log('still streaming after 2 min:', [...new Set(late)].join(' '))
    for (const p of await page.evaluate(count) as { at: string; units: number; names: string[]; failed?: string }[]) {
      if (p.failed !== undefined) failures.push(p.at + ' does not link: ' + p.failed)
      const key = p.units + ' ' + p.names.join(' ')
      const seen = programs.get(key) ?? { units: p.units, names: p.names, at: [] }
      if (!seen.at.includes(p.at)) seen.at.push(p.at)
      programs.set(key, seen)
    }
    console.log(group[0].site, '…', group.at(-1)!.site, 'done')
  }
})
const sorted = [...programs.values()].sort((a, b) => b.units - a.units)
mkdirSync(scratch, { recursive: true })
writeFileSync(scratch + '/textures.json', JSON.stringify(sorted, null, 1))
console.log(sorted.length, 'kinds of program,', new Set(chosen.map(s => s.site)).size, 'places; the fullest:')
for (const p of sorted.filter((p, i) => i < 8 || p.units > units)) console.log(p.units, p.names.join(' '), '—', p.at.slice(0, 8).join(' '))
assert.deepEqual([...new Set(failures)], [])
assert.deepEqual(sorted.filter(p => p.units > units), [])
