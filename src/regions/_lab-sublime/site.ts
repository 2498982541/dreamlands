import type { SiteDef } from '../../core/site.ts'

export const site: SiteDef = {
  id: '_lab-sublime', scene: null, owns: {}, anchors: {},
  frame: 'surface', zone: 'ground', origin: [0,250,0], yaw: 0, radius: 200,
  realm: { id: 'sublime', inks: [0xa36d61,0x26171e,0xff8241], paper: 0xe1ad89, shadowFloor: .01 },
  light: {
    name: 'Ngranek', time: { mode: 'fixed', hour: 6.9 }, sky: true, sun: true,
    direct: 0xff7433, ambient: 0x5c526c, horizon: 0xe1835c, hazeDistance: 547,
  },
  views: [
    { name: 'Likeness in the cliff', eye: [0,35,105], target: [0,42,0], fov: 46 },
    { name: 'The long eyes', eye: [31,49,59], target: [-12,55,10], fov: 42 },
  ],
  must: [],
}
