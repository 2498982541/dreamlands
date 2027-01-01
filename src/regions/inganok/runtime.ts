import { InstancedMesh } from 'three'
import { ranges } from '../../stream/cells.ts'
import { frameToLocal } from '../../core/coordinates.ts'
import type { Group } from '../../life/data.ts'
import { group } from '../../life/motion.ts'
import { attachGarden, beforePlants } from '../../render/extensions/flora.ts'
import { life } from '../../render/extensions/life.ts'
import { live } from '../_kit-west/live.ts'
import { grey } from '../_kit-onyx/grey.ts'
import { answer } from './answer.ts'
import { ceremony } from './hour.ts'
import { finish } from './ritual.ts'
import { crown, quay, shrine } from './plan.ts'

const wharf=quay+.046
export const residents=[
  {kind:'sailor',action:'walk',path:[[4,wharf,193],[4,wharf,172],[2,wharf,172],[2,wharf,193]],count:2},
  {kind:'sailor',action:'talk',path:[[-5,wharf,173]],count:3},
  {kind:'merchant',action:'carry',path:[[-35,wharf,155],[-13,wharf,155],[-12,wharf,151],[-33,wharf,151]],count:4},
  {kind:'merchant',action:'talk',path:[[23,wharf,155]],count:3},
  {kind:'sailor',action:'stand',path:[[-14,quay+.078,141]],yaw:2.45},
  {kind:'sailor',action:'talk',path:[[17,quay+.078,137]],count:2},
  {kind:'merchant',action:'walk',path:[[-9,crown,66],[-4,crown,66],[-4,crown,72],[-9,crown,72]]},
  {kind:'woman-with-jar',action:'stand',path:[[7,crown,68]],yaw:-1.3},
  {kind:'merchant',action:'walk',path:[[-17,0,12],[12,0,12],[14,0,19],[-17,0,19]],count:4},
  {kind:'child',action:'talk',path:[[-21,0,17]],count:2},
  {kind:'noblewoman',action:'walk',path:[[24,0,2],[30,0,1],[28,0,-22],[23,0,-20]],count:2},
  {kind:'merchant',action:'talk',path:[[-28,0,-9]],count:2},
  {kind:'gardener',action:'sweep',path:[[88,shrine,-12]],yaw:1.2},
  {kind:'noblewoman',action:'stand',path:[[102,shrine,-27]],yaw:-1.3},
  {kind:'camel-driver',action:'talk',path:[[72,shrine+.078,-103]],count:3},
  {kind:'camel-driver',action:'stand',path:[[81,shrine,-105]],yaw:-1.65},
] satisfies Group[]

export const attach=live([],async rt=>{
  attachGarden(rt)
  const reach:Record<string,number>={
    'foliage-rose':53,'foliage-vine':58,'foliage-iris':50,'foliage-cypress':115,
    'runlets':92,'onyx-flags':68,'onyx-carving':67,'paving-flowers':119,'onyx-balcony':113,
  }
  for(const group of rt.root.children) {
    const r=reach[group.name]
    if(r) for(const mesh of group.children) if(mesh instanceof InstancedMesh) {
      const limit=r+mesh.boundingSphere!.radius
      ranges.set(mesh,d=>{mesh.visible=d<limit})
    }
  }
  const [sky,hour,echoes,people]=await Promise.all([grey(rt,310),ceremony(rt),answer(rt),
    life(rt.gpu).add(rt.site,'people',models=>residents.flatMap(g=>
      group(rt.site,g,models[g.kind],'people').map(m=>{
        const move=m.move
        // Omit each procession from walking time so nobody jumps when the bell releases them.
        m.move=t=>{
          const at=t%120
          move(Math.floor(t/120)*(120-finish)+Math.max(0,at-finish))
          if(at<finish) {
            m.body.action='bow'
            m.body.seconds=Math.min(at,m.body.model.clips.bow.seconds*.49)
          }
        }
        return m
      }))),
  ])
  // The steep rise to the high street screens each forecourt from the other.
  const port=rt.root.children.filter(o=>/^(city-gate|sea-taverns|freight|harbour-lamps|floor-flagstones-quay|bannister-126)$/.test(o.name))
  const court=rt.root.children.filter(o=>/^(lodge-|masked-priest|stiff-gait|fish-pools|pleasure-garden|pleasure-walk|runlets|paving-flowers|fan-inlay|gold-paving|onyx-flags)/.test(o.name))
  const off=beforePlants(rt.gpu,({eye})=>{
    if(!rt.root.visible) return
    const [x,y,z]=frameToLocal(rt.site,eye)
    const north=z<12&&y<19&&Math.abs(x)<90
    const south=z>106&&y<4&&Math.abs(x)<96
    for(const p of port) p.visible=!north
    for(const p of court) p.visible=!south
  })
  return ()=>{off();sky();hour();echoes();people()}
})
