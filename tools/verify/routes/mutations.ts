import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'

const cwd = mkdtempSync(tmpdir()+'/mutations-')
const requested = process.argv.slice(2)
const pending = new Set(requested)
for (const file of ['src','tools','content','docs','index.html','package.json','vite.config.ts','tsconfig.json'])
  cpSync(file,cwd+'/'+file,{ recursive:true })
symlinkSync(resolve('node_modules'),cwd+'/node_modules')
mkdirSync(cwd+'/build')
for(const dir of ['assets','yard','models']) symlinkSync(resolve('build/'+dir),cwd+'/build/'+dir)

function reject(file: string,original: string,mutation: string,check: string,error: string) {
  if (requested.length && !requested.includes(check)) return
  pending.delete(check)
  const path = cwd+'/src/'+file+'.ts'
  const source = readFileSync(path,'utf8')
  assert.equal(source.split(original).length,2,file+' mutation target changed')
  writeFileSync(path,source.replace(original,mutation))
  const result = spawnSync('tools/heavy.sh',['pnpm',...check.split(' ')],{ cwd,encoding:'utf8' })
  writeFileSync(path,source)
  const output = result.stdout+result.stderr
  writeFileSync(cwd+'/'+file.split('/').at(-2)+'-'+error+'.log',output)
  assert.ok(result.status && output.includes(error),check+' did not reject '+file+' as expected\n'+output)
  console.log('Rejected',file,'by',check,'—',error)
}

reject('routes/threshold/way','ahead>.25','ahead>9','verify:wood','blocked on')
reject('routes/sarkomand/route','},true)','},false)','verify:routes sarkomand','sarkomand direction')
reject('routes/scenery','if (steps)',"if (steps && id!=='koth')",'verify:routes koth','koth missing treads')
reject('travel/simulation','if (!this.blend) this.steer(c)',"if (!this.blend && this.frame!=='moon') this.steer(c)",
  'verify:fuzz moon','moon sustained input made no progress')
reject('app/game','new Contact(field.terrain,stream.solids)',
  "new Contact({ ...field.terrain,sample:() => ({ height:0,ground:'rock',wetness:0,excluded:false }) },[])",
  'verify:fuzz surface','missing game terrain or collision set')
reject('travel/simulation','run:gaits.run.speed','run:6.5','verify:journey','outside ±10% of 225 s')
reject('regions/celephais/life','...priests.map','...priests.slice(0,0).map','verify:celephais walk','missing priests in the city')
reject('travel/simulation','this.ride.step(this,dt)','','verify:quarry walk','Mount at Urg')
reject('vehicles/galley','gangway:[x,y,0]','gangway:[x,-10,0]','verify:journey','galley gangway socket')
assert.deepEqual([...pending],[],'unknown mutation checks')
console.log('Mutation logs in',cwd)
