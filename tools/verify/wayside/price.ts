import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { siteIds } from '../../bake/sites.ts'
import type { Row } from '../../node/price.ts'

const views=['tanarian-hills:0','tanarian-hills:5',...[0,1,2,3,4,5].map(i=>'kuranes-manor:'+i),
  ...siteIds.filter(id=>id.startsWith('wayside-')).flatMap(id=>[id+':0',id+':1'])]
if(!process.argv[2])console.log(views.join(','))
else {
  const rows:Row[]=JSON.parse(readFileSync(process.argv[2],'utf8'))
  const costs=views.map(view=>rows.find(r=>r.view===view.replace(':','-')&&r.tier==='ultra')!)
  const failed=costs.filter(r=>r.calls>800||r.triangles>2500000||r.wall>12)
  console.log(costs.length,'views at ultra,',costs.filter(r=>r.wall<=9).length,'at or below 9 ms')
  console.table(failed.map(({view,wall,triangles,calls})=>({view,wall,triangles,calls})))
  assert.equal(failed.length,0)
}
