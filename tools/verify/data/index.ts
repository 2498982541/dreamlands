import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { frames } from '../../../src/core/frames.ts'
import type { PassageSource } from '../../../src/core/passages.ts'
import { readSite, siteIds } from '../../bake/sites.ts'
import world from '../../../docs/world/locations.json' with { type: 'json' }
import voices from '../../../content/voices.json' with { type: 'json' }

const { locations } = world
const places = new Map(locations.map(l => [l.id,l]))
const scenes = Array.from({ length: 23 }, (_,i) => i+1)
// Independent AC1 inventory so a deletion can be reported by name.
const expected = new Set(`enchanted-wood ulthar nir hatheg mt-lerion mt-thurai hatheg-kla stony-desert dylath-leen parg sunken-city
baharna yath yath-ruins ngranek andahad oukranos kiran thran kled hlanith ogrothan sacred-fount nkraal
mfunhoo darkwood yeiroth mt-dlareth zakarion thorabon drinen mtal celephais mt-aran tanarian-hills
nithy-vash hazuth-kleg yuth serannian ilek-vad gnorri zulan-thek forbidden-lands gak rinar city-not-well
mhor zar thalarion xura sona-nyl crystal-headlands aphorat caves-of-life ennon basalt-pillars sarnath ib
akurion ilarnek thraa kadatheron rokol dothur implan bnazic sydathria jaren sinara narthos liranian
mt-sidrak cuppar-nombo golthoth oonai teloth mt-thorin theelys bleak-mountains ossaran ayell-tzarthica
nomad-lands myngar stethelos zais ishara olathoe mt-noton mt-kadiphonek daikos banof zobna gnophkehs
house-of-worm vornai selarn urg inganok giant-quarry rock-desert sentinels kadath-pass kadath leng
monastery valley-spiders sarkomand nameless-rock lelag-leng unknown-lands pnath thok ghoul-crag gug-city
koth zin sarkomand-stair ngranek-rubble fungus-forest sterile-lake underground-sea flaunth deeper-slumber
cavern-flame moon-city moon-fungi sunset-city bronze-gate outer-void`.split(/\s+/))
const duplicates = locations.filter((l,i) => locations.findIndex(x => x.id === l.id) !== i)
const missing = [...expected].filter(id => !places.has(id))
const extra = [...places.keys()].filter(id => !expected.has(id))
assert.ok(!duplicates.length && !missing.length && !extra.length,
  'Location ids — duplicate [' + duplicates.map(l => l.id) + '] missing [' + missing + '] unexpected [' + extra + ']')
assert.equal(places.size,129)
assert.equal(locations.filter(l => l.source === 'map_only').length,46)
assert.deepEqual(new Set(locations.map(l => l.scene).filter(n => n !== null)), new Set(scenes))
for (const l of locations) {
  assert.match(l.id,/^[a-z0-9-]+$/)
  assert.ok(l.source === 'text' || l.source === 'map_only',l.id)
  assert.equal(l.u === null,l.v === null)
  assert.equal(l.u !== null,['surface','underworld'].includes(l.layer))
}
assert.equal(locations.filter(l => l.u === null).length,7)
assert.deepEqual(locations.filter(l => l.layer === 'hidden').map(l => l.id).sort(), ['bronze-gate','sunset-city'])
const outside = locations.filter(l => [l.u,l.v].some(n => n !== null && (n < 0 || n > 1)))
assert.deepEqual(outside.map(l => l.id).sort(), ['basalt-pillars','mhor'])

const owners = new Map<string,string>()
for (const id of siteIds) {
  const site = await readSite(id)
  assert.ok(frames[site.frame].zones[site.zone], site.zone)
  assert.ok(site.views.length, id)
  assert.equal(new Set(site.views.map(v => v.name)).size,site.views.length)
  assert.ok(existsSync('src/regions/' + id + '/bake.ts'),id)
  for (const location of Object.keys(site.owns)) {
    assert.ok(places.has(location),'Unknown location ' + location)
    assert.ok(!owners.has(location),'Duplicate ownership of ' + location + ' by ' + owners.get(location) + ' and ' + id)
    owners.set(location,id)
  }
}

function normalized(text: string) { return text.trim().replace(/\s+/g,' ') }
const passages: PassageSource[] = JSON.parse(readFileSync('content/passages.json','utf8'))
const byId = new Map(passages.map(p => [p.id,p]))
assert.ok(byId.size)
assert.equal(byId.size,passages.length)
// The English originals are not in the repository. Every quotation found in them is sealed by its hash,
// so a copy without them still notices a changed word. `--seal` seals anew after comparing.
const seals = 'content/quotations.json', sealed: Record<string,string> = JSON.parse(readFileSync(seals,'utf8'))
const originals = existsSync('reference/en'), seal = process.argv.includes('--seal')
assert.ok(originals || !seal,'Sealing needs the originals in reference/en')
const quoted: Record<string,string> = {}
for (const { id, source, owner, lines, trigger, tone } of passages) {
  assert.match(id,/^[a-z0-9-]+$/)
  assert.ok(Object.hasOwn(voices,tone),id)
  assert.ok(lines.length && lines.every(l => l.zh.trim() && l.en.trim()),id)
  const quotation = normalized(lines.map(l => l.en).join(' '))
  if (originals) assert.ok(normalized(readFileSync('reference/en/' + source + '.txt','utf8')).includes(quotation), 'Quotation mismatch ' + id)
  quoted[id] = createHash('sha256').update(source + '\n' + quotation).digest('hex')
  if (!seal) assert.equal(quoted[id],sealed[id],'Quotation changed: put the original in reference/en and run pnpm verify:quotes --seal. ' + id)
  if (trigger.on === 'route') {
    assert.match(owner,/^route:[a-z0-9-]+$/)
    assert.ok(trigger.at >= 0 && trigger.at <= 1,id)
  } else {
    assert.equal(places.get(owner)?.source, 'text',owner)
    if (trigger.on === 'enter') {
      assert.ok(trigger.anchor && trigger.radius > 0,id)
      if (owners.has(owner)) assert.ok((await readSite(owners.get(owner)!)).anchors[trigger.anchor],id)
    } else {
      assert.ok(trigger.on === 'seen' && trigger.view,id)
      if (owners.has(owner)) {
        const site = await readSite(owners.get(owner)!)
        const reveal = site.views.find(v => v.name === trigger.view)?.reveal
        assert.ok(reveal?.target && reveal.minShare > 0 && reveal.minShare <= 1,id)
      }
    }
  }
}
if (seal) writeFileSync(seals,JSON.stringify(quoted,null,1)+'\n')
console.log('129 locations, 23 scenes, 46 map-only, 7 unmapped, 2 outliers.', passages.length, originals ? 'verbatim quotations.' : 'sealed quotations (no originals here to compare).')

interface Coverage {
  scenes: Record<string,string[]>
  regions: Record<string,string[]>
  // Regions the texts name without describing. AC12 gives them no quotation.
  namedOnly: string[]
}
const file = 'content/coverage.json'
if (existsSync(file)) {
  const coverage: Coverage = JSON.parse(readFileSync(file,'utf8'))
  assert.deepEqual(new Set(Object.keys(coverage.scenes)), new Set(scenes.map(String)))
  for (const [number, ids] of Object.entries(coverage.scenes)) {
    assert.ok(Array.isArray(ids) && ids.length,number)
    for (const id of ids) {
      const passage = byId.get(id)
      assert.ok(passage, id)
      assert.ok(passage.owner.startsWith('route:') || places.get(passage.owner)?.scene === Number(number),id)
    }
  }
  for (const [region, ids] of Object.entries(coverage.regions)) {
    assert.equal(places.get(region)?.source,'text',region)
    assert.ok(Array.isArray(ids) && ids.length && ids.every(id => byId.has(id)),region)
  }
  for (const l of locations.filter(l => l.tier === 'region' && l.source === 'text'))
    assert.notEqual(l.id in coverage.regions,coverage.namedOnly.includes(l.id),l.id)
} else {
  console.log('No authored coverage.json yet. Checked all existing triggers and owners. Full AC12 coverage pending.')
}
