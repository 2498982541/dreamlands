// What plays where, computed for the whole world: every place and wayside, every leg of every passage,
// the edge of the world, and every recording the engine can ask for.
import assert from 'node:assert/strict'
import { globSync, readFileSync, statSync } from 'node:fs'
import regions from '../../../content/music/regions.json' with { type:'json' }
import locations from '../../../docs/world/locations.json' with { type:'json' }
import { edge, journeys, silence, underWay } from '../../../src/audio/score.ts'
import { stems, themes, type Library, type Theme } from '../../../src/audio/types.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import type { Passage } from '../../../src/routes/path.ts'
import { brink } from '../../../src/terrain/field.ts'
import { readSite, siteIds } from '../../bake/sites.ts'
import { find, terrain } from '../routes/slice.ts'
import { places } from '../world/fields.ts'

const R=regions as Record<string,{theme:Theme;sounds:string[]}>
const sites=await Promise.all(siteIds.filter(id=>!id.startsWith('_')).map(readSite))
const marks=sites.flatMap(s=>Object.entries(s.owns).map(([id,a])=>({id,frame:s.frame,at:localToFrame(s,s.anchors[a].position)})))
for(const p of places) if(!marks.some(m=>m.id===p.id)) marks.push({id:p.id,frame:p.frame,at:p.position})
assert.deepEqual(marks.map(m=>m.id).sort(),locations.locations.map(l=>l.id).sort(),'every location has a mark')
const nearest=(frame:string,p:readonly number[])=>marks.filter(m=>m.frame===frame)
  .reduce((a,b)=>Math.hypot(...a.at.map((v,i)=>v-p[i]))<Math.hypot(...b.at.map((v,i)=>v-p[i]))?a:b)

for(const s of sites.filter(s=>!Object.keys(s.owns).length)) {
  const {id}=nearest(s.frame,s.origin)
  console.log('wayside',s.id,'→',id,R[id].theme)
}

// The bright tunes. None belongs on the way over the edge.
const bright:Theme[]=['celephais','thran_oukranos','sunset_city','ulthar_skai']
for(const file of globSync('src/routes/*/route.ts')) {
  const route:Passage=(await import('../../../'+file)).route.fit(find,terrain)
  const legs=journeys[route.id]
  assert.equal(legs?.length,route.segments.length,route.id+' legs')
  for(const [i,leg] of legs.entries()) console.log('passage',route.id,i,route.segments[i].frame,
    leg.map(([from,theme])=>from+' '+theme).join(' → '))
}
const galley:Passage=(await import('../../../src/routes/black-galley/route.ts')).route.fit(find,terrain)
for(const [i,leg] of galley.segments.entries()) for(let k=0;k<=100;k++) {
  const theme=underWay('black-galley',i,k/100)
  assert.ok(!bright.includes(theme),'black galley '+i+' '+k)
  const [x,,z]=leg.sample(leg.length*k/100).position
  if(i===1||i===0&&edge(x,z)) assert.equal(theme,'lost_cities','galley at the edge')
}
for(const along of [0,.5,1]) for(const leg of [0,1]) assert.equal(underWay('celephais-serannian',leg,along),'celephais')

// The edge itself, however one comes to it.
for(let z=-2000;z<=14000;z+=200) assert.ok(edge(brink(z)+200,z),'at the edge')
assert.ok(!edge(find('celephais')[0],find('celephais')[2]))
assert.equal(R['basalt-pillars'].theme,'lost_cities')

assert.equal(silence(1,true,Infinity),0,'a passage is heard in the night and the void')
assert.equal(silence(1,false,0),0,'the throne hall is heard')
assert.equal(silence(1,false,3000),1,'the night beyond the crest is silent')
const night=marks.filter(m=>m.frame==='surface'&&terrain.sample.nightfall(m.at[0],m.at[2])>.02)
console.log('night',night.map(m=>m.id+' '+terrain.sample.nightfall(m.at[0],m.at[2]).toFixed(2)).join(', '))

for(const theme of Object.keys(themes)) console.log('theme',theme,Object.keys(R).filter(id=>R[id].theme===theme).join(' '))

// The package copies build/assets/audio whole; what the engine asks for must be in it.
const base='build/assets/audio/'
const library:Library=JSON.parse(readFileSync(base+'manifest.json','utf8'))
assert.deepEqual(library.regions,regions,'bake:audio is stale')
const listed=new Set(library.clips.map(c=>c.audio))
const asked=[
  ...Object.keys(themes).flatMap(t=>stems.map(s=>'music/'+t+'/'+s)),
  ...Object.entries(R).flatMap(([id,r])=>['ambience/places/'+id,...r.sounds.map(s=>'ambience/'+s)]),
  ...Object.keys(library.scenes).map(k=>'ambience/scenes/'+k),
  ...library.passages.map(p=>'narration/'+p.id),
].map(name=>name+'.opus')
for(const file of asked) assert.ok(listed.has(file),'not listed '+file)
for(const file of listed) assert.ok(statSync(base+file).size>0,file)
const code=globSync('src/**/*.ts').map(f=>readFileSync(f,'utf8')).join('\n')
for(const [,kind] of code.matchAll(/\b(?:voice|drone|scene)\('([a-z0-9-]+)'/g)) assert.ok(kind in library.scenes,'no scene '+kind)
console.log(listed.size,'recordings listed and present')
