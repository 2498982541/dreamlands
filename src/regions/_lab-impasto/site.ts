import type { SiteDef } from '../../core/site.ts'

export const site: SiteDef = {
  id: '_lab-impasto', scene: null, owns: {}, anchors: {},
  frame: 'surface', zone: 'ground', origin: [0,40,0], yaw: 0, radius: 85,
  realm: { id: 'impasto', inks: [0xfffbfd,0xffbc3d,0x13ced2], paper: 0xffe7c5, shadowFloor: .04 },
  light: {
    name: 'Forever morning', time: { mode: 'fixed', hour: 9.5 }, sky: true, sun: true,
    direct: 0xffe8bc, ambient: 0x939aca, horizon: 0xbbe6ff, hazeDistance: 2200,
  },
  views: [
    { name: 'Court of the sea', eye: [0,1.94,9], target: [-.54,2.74,0], fov: 48 },
    { name: 'The lotus', eye: [0,2.33,4.9], target: [-3.4,4.86,1], fov: 46 },
  ],
  must: [],
}
