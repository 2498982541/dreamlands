import type { SiteDef } from '../../core/site.ts'

export const site: SiteDef = {
  id: '_fixture', scene: null, owns: {},
  frame: 'surface', zone: 'ground', origin: [16960, 0, 2096], yaw: 0.2, radius: 62,
  anchors: { centre: { position: [0,3.85,0], landmark: 'moon' }, approach: { position: [0,0,7] } },
  realm: { id: 'impasto', inks: [0xffe4b3, 0x11899b, 0xffa634], paper: 0xfff3cc, shadowFloor: .08 },
  light: {
    name: 'late sun', time: { mode: 'fixed', hour: 16 }, sky: true, sun: true,
    direct: 0xffe5bc, ambient: 0x759bd2, horizon: 0x9fc5de, hazeDistance: 18000,
  },
  terrain: {
    bounds: [-6,-6,6,6], priority: 1, feather: 1,
    sample: (x,z,h) => ({ height: h, ground: 'marble', wetness: 0, excluded: x*x + z*z < 16 }),
  },
  views: [
    { name: 'orrery', eye: [7.5,3.4,16], target: [0,3.35,0], fov: 33, reveal: { target: 'moon', minShare: .01 } },
    { name: 'meridian', eye: [-6,7,8], target: [0,3.6,0], fov: 43 },
  ],
  must: [
    { evidence: 'geometry', text: 'A suspended moon', name: 'moon' },
    { evidence: 'count', text: 'Two fixed meridians', names: ['east','west'], count: 2 },
    { evidence: 'absence', text: 'No suspension wire', name: 'wire' },
    { evidence: 'sequence', text: 'The orbit begins', events: ['wound','turning'] },
    { evidence: 'sound', text: 'A chime cue at release', name: 'chime' },
    { evidence: 'view', text: 'The moon is framed in brass', view: 'orrery' },
  ],
}
