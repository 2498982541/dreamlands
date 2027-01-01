import assert from 'node:assert/strict'
import { globSync,readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { visitAreas, visits } from '../../../src/travel/visits.ts'
import { cues } from '../../../src/audio/motion.ts'
import { EventBus } from '../../../src/core/events.ts'
import { newGame } from '../../../src/core/save.ts'
import { readSite, siteIds } from '../../bake/sites.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import hints from '../../../content/ui/route-hints.json' with { type:'json' }
import docks from '../../../content/world/harbours.json' with { type:'json' }
import { routeHint } from '../../../src/ui/hints.ts'
import { landmarks,locations } from '../../../src/routes/places.ts'
import type { Passage } from '../../../src/routes/path.ts'
import { flat } from '../../../src/terrain/index.ts'
import { landmarks as surveyed } from '../../../src/terrain/places.ts'

const {regions,scenes}=JSON.parse(readFileSync('build/assets/audio/manifest.json','utf8')) as import('../../../src/audio/types.ts').Library
const sounds=new Set(['step','oar','wing',...Object.keys(scenes),...Object.values(regions).flatMap(r=>r.sounds)])
for(const file of globSync('src/routes/*/route.ts')) {
  const route:Passage=(await import('../../../'+file)).route
  assert.notEqual(route.from.site,'zakarion')
  for(const segment of route.segments) for(const [,name] of segment.cues) {
    const silent=name==='silence'||name==='waves-cease'
    assert.ok(silent?cues[name]==='':sounds.has(cues[name]),'unmapped travel sound '+name)
  }
}


const sites=await Promise.all(siteIds.filter(id=>!id.startsWith('_')).map(readSite))
const terrain={...flat,places:surveyed(flat)}
const find=landmarks(sites,{},terrain.places)
const areas=visitAreas(find,sites,terrain.places)
const waysides=sites.filter(site=>site.id.startsWith('wayside-')||site.id==='kuranes-manor')
assert.equal(areas.length,129)
assert.equal(waysides.filter(site=>site.id.startsWith('wayside-')).length,24)

const events=new EventBus()
const state=newGame('surface',{position:[0,0,0],forward:[0,0,-1],up:[0,1,0]})
const track=visits(state,events,find,sites,terrain)
let inside='',hits=0
events.on('event',({site,name})=>{
  if(name==='enter') { assert.equal(inside,'',site); inside=site; hits++ }
  if(name==='leave') { assert.equal(inside,site); inside='' }
})
events.on('visit',({place})=>assert.equal(inside,place))
let overlaps=0
const p=new Vector3()
for(const a of areas) {
  for(const b of areas) {
    if(a.id>=b.id||a.frame!==b.frame||Math.hypot(a.point.x-b.point.x,a.point.z-b.point.z)>a.reach+b.reach) continue
    overlaps++
    for(let step=0;step<=20;step++) track(a.frame,p.lerpVectors(a.point,b.point,step/20))
  }
}
for(const site of waysides) {
  const [left,top,right,bottom]=site.terrain!.bounds
  for(let x=left;x<=right;x+=5) for(let z=top;z<=bottom;z+=5)
    track(site.frame,p.set(...localToFrame(site,[x,.5,z])))
}
for(const id of ['nir','ulthar','enchanted-wood','celephais','baharna','ngranek']) {
  const site=sites.find(site=>site.id===id)!
  track(site.frame,p.set(...find(id)).addScalar(.1))
  assert.equal(inside,id)
  track(site.frame,p.set(...find(id)).add(new Vector3(0,18,0)))
  assert.equal(inside,id,'low flight in '+id)
}
const gardens=sites.find(site=>site.id==='celephais-gardens')!
track(gardens.frame,p.set(...localToFrame(gardens,[0,65,0])))
assert.equal(inside,'celephais')
assert.ok(overlaps>0&&hits>0)
const hintedScenes=new Set(Object.keys(hints).map(id=>locations.get(id)?.scene))
for(let scene=1;scene<=22;scene++) assert.ok(hintedScenes.has(scene),'missing hint for scene '+scene)
for(const id of Object.keys(docks)) assert.ok(routeHint(id,'zh')&&routeHint(id,'en'),'missing harbour hint '+id)
console.log(areas.length+' places, '+waysides.length+' waysides, '+overlaps+' overlapping horizontal ranges, '+hits+' exclusive arrivals')
