import type { Attach, SiteDef } from '../core/site.ts'
import type { Passage } from '../routes/path.ts'

const defs = import.meta.glob<SiteDef>('../regions/*/site.ts', { eager: true, import: 'site' })
const modules = import.meta.glob<Attach>('../regions/*/runtime.ts', { import: 'attach' })
export const sites = Object.fromEntries(Object.values(defs).map(site => [site.id, site]))
export const runtimes = Object.fromEntries(Object.entries(modules).map(([file, load]) => [file.split('/')[2], load]))
export const routes = import.meta.glob<Passage>('../routes/*/route.ts', { eager: true, import: 'route' })

const placementFiles = import.meta.glob<import('../routes/places.ts').Placements>(
  '../../content/world/placements.json',{ eager:true,import:'default' })
export const placements = Object.values(placementFiles)[0] ?? {}
