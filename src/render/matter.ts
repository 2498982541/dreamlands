import type { SiteDef } from '../core/site.ts'
import { materials, type MaterialName } from './material-layout.ts'

export const slots = 24
// A bond can be laid larger or smaller than it was scanned.
// 'plain' is skin, leaf and fur: the colour of the model without any grain.
export type Stuff = MaterialName | 'plain' | readonly [name: MaterialName, scale: number]
export type Matters = Readonly<Record<string, Stuff | readonly Stuff[]>>
export interface Climate { damp: number; moss: number; dust: number; snow: number; soot: number }
export type Look = 'bright' | 'oil' | 'dark' | 'print'
export const looks: readonly Look[] = ['bright','oil','dark','print']

// The kits have named their parts alike from the start. The first match wins.
const names: readonly [RegExp, Stuff][] = [
  [/foliage|leaf|flower|vine|ginkgo|crown|(?<!s)tree|life-|yak|horse|horned|bird|grass|apples|cabbages|loaves|fruit/,'plain'],
  [/^(door|shutter|gate-leaf|cart|crate|barrel|cask|bench|table|stall|picket|planks|deck|pier|jetty|hull|bracket|tub|game-table)/,'oak'],
  [/thatch/,'thatch'], [/shingle|roof-wood/,'shingles'], [/cupola|dome|gore/,'copper'],
  [/^(roof|tiles|dormer)/,'clayRoof'], [/^(lamp|lantern|fittings|iron|chain|anchor)/,'iron'],
  [/bronze|statue|helmsman/,'bronze'], [/^(jar|pot|potter|urn)/,'terracotta'],
  [/awning|sail|tent|canvas|sack|wool/,'canvas'], [/banner|carpet|silk|cloth/,'silk'],
  [/ice|serac|rime|glacier/,'ice'], [/snow/,'snow'],
  [/scree|rubble|shingle|gravel|moraine/,'scree'],
  [/trunk|bough|bark|log|^tree|root/,'oakBark'],
  [/erratic|boulder|^(slab|stone|block|splinter|pebble)-|granite|crag|chimney|tor|menhir/,'granite'],
  [/cliff|ridge|flute|strata|rock|range|bluff|schist|shale/,'strata'],
  [/pavement|street|paving|terrace|court|quay|wharf|steps|stair|podium/,'flagstones'],
  [/drystone|field-wall|fold/,'dryStone'], [/wall|tower|rampart|bridge|arch|pier/,'limestone'],
  [/house|shell|hut|hovel|cottage/,'plasterPale'],
  [/column|capital|statue|frieze|ornament|trim|frame/,'trim'],
]
const dark: readonly [RegExp, Stuff][] = [
  [/rock|quay|lighthouse|tower|taverns|gate$/,'basalt'], [/street|stair|paving/,'basaltPaving'],
  [/onyx|polished/,'onyx'], [/snow|rime/,'snow'], [/scree|shingle|cairn|fracture/,'granite'],
  [/apron|ground|trail/,'frozenEarth'], [/trunk|bough|arch|dead|log|root|oak/,'oakBark'],
  [/door|deck|hull|planks/,'timber'], [/schist|ridge|cliff/,'strata'],
]

const engraved = new Set(['sentinels','giant-quarry','onyx-path','rock-desert','deeper-slumber','cavern-flame','outer-void'])

export function lookOf(site: SiteDef): Look {
  if (site.look) return site.look
  if (/^(celephais|serannian)/.test(site.id)) return 'oil'
  if (site.realm.id!=='carved') return 'bright'
  return engraved.has(site.id) || site.frame!=='surface' ? 'print' : 'dark'
}

const usual: Record<Look,Climate> = {
  bright:{ damp:.6, moss:.5, dust:.3, snow:0, soot:.35 },
  oil:   { damp:.35, moss:.3, dust:.15, snow:0, soot:.15 },
  dark:  { damp:.8, moss:.35, dust:.1, snow:0, soot:.55 },
  print: { damp:.2, moss:0, dust:.2, snow:0, soot:.4 },
}
export const climateOf = (site: SiteDef): Climate => ({ ...usual[lookOf(site)],...site.climate })

export function stuffOf(site: SiteDef, object: string): readonly Stuff[] {
  const own = site.matter ?? {}
  const key = Object.keys(own).filter(k => object.startsWith(k)).sort((a,b) => b.length-a.length)[0]
  if (key===undefined) {
    const night = site.realm.id==='carved'
    const rules = night ? [...dark,...names] : names
    return [rules.find(([name]) => name.test(object))?.[1] ?? (night ? 'granite' : 'trim')]
  }
  const found = own[key]
  return typeof found==='string' || typeof found[1]==='number' ? [found as Stuff] : found as readonly Stuff[]
}

export function matterUniforms(list: readonly Stuff[]) {
  const layers = new Float32Array(slots), scales = new Float32Array(slots)
  for (let i=0; i<slots; i++) {
    const stuff = list[Math.min(i,list.length-1)]
    const [name,scale] = typeof stuff==='string' ? [stuff,1] : stuff
    layers[i] = name==='plain' ? -1 : materials[name].layer
    scales[i] = scale
  }
  return { uMatter:{ value:layers }, uStretch:{ value:scales } }
}
