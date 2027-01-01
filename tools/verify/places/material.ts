import { FrontSide } from 'three'
import type { MaterialFactory } from '../../../src/render/material.ts'
import type { FrameGraph } from '../../../src/render/graph.ts'
import { kinds } from '../../../src/terrain/field.ts'
import { pixel } from './probes.ts'

const channel = { value: 0 }
const probe: MaterialFactory = ({ uniforms }) => {
  uniforms.uChannel = channel
  return {
    vertex: '', discard: '', side: FrontSide,
    surface: `
      uniform int uChannel;
      vec3 surface(){
        if(uChannel==0) return vRealm.xyz;
        if(uChannel==1) return vec3(vRealm.w,vLand.x,vLand.z);
        return vec3(vChart,length(vFlow));
      }`,
  }
}

export function install(graph: FrameGraph) {
  graph.materials.impasto = graph.materials.carved = graph.materials.sublime = probe
}

export function material() {
  const { graph, world, camera } = window.relief
  const { renderer, buffers } = graph, gl = renderer.getContext() as WebGL2RenderingContext
  camera.up.set(0, 0, -1)
  const north = world.sample('surface', 0, -13500)
  const water = world.water('surface', 0, -13500)
  const space = pixel([0, 3300, -13500], [0, -1, 0], 'surface', 2)
  const dark = graph.uniforms.uDirect.value.getHex() === 0 && graph.uniforms.uHorizon.value.getHex() === 0
  const group = world.root.getObjectByName('surface')!
  const empty = [0, 1, 2, 3, 4].every(i => !group.getObjectByName('clipmap/' + i)!.visible)
  const east = pixel([25000, 3000, 0], [0, -1, 0], 'surface', 2)
  for (const group of world.root.children) for (const mesh of group.children) mesh.visible = mesh.name.startsWith('clipmap/')
  const data = new Float32Array(4)
  function read(x: number, z: number, frame: 'surface' | 'underworld' | 'sunset', mode: number) {
    channel.value = mode
    const hit = pixel([x, 3600, z], [0, -1, 0], frame, 2)
    renderer.setRenderTarget(buffers.colour)
    gl.readPixels(32, 32, 1, 1, gl.RGBA, gl.FLOAT, data)
    renderer.setRenderTarget(null)
    return { rgb: Array.from(data.slice(0, 3)), height: hit.point.y }
  }
  const x = -2044 + 512 / 3, z = 2052 + 512 / 3
  const attributes = read(x, z, 'surface', 1).rgb
  const ground = kinds.indexOf(world.sample('surface', x, z).ground)
  const chart = read(x, z, 'surface', 2).rgb
  const areas = ([
    [x, z, 'surface'], [-2044, 2052, 'surface'], [-1532, 2052, 'surface'],
    [1488, 6433, 'surface'], [0, 200, 'underworld'], [0, 0, 'sunset'],
  ] as const).map(([a, b, frame]) => {
    const { rgb, height } = read(a, b, frame, 0)
    const weights = world.realm(frame, frame === 'surface' && height < 0 ? 'seabed' : 'ground', a, b)
    return { rgb, weights }
  })
  const dusk = world.sample('surface', 0, -11264)
  return { attributes, ground, chart, x, z, areas, north, dusk, dark, water, empty, space: space.id, east: east.id, gl: gl.getError() }
}
