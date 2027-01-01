import assert from 'node:assert/strict'
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { bundle, scratch } from './bundle.ts'
import { batch } from './remote.ts'

const root=process.cwd(), dir=scratch+'/journey'
const {saves}=JSON.parse(readFileSync(dir+'/log.json','utf8'))
const names=['steps','temple','deck','terrace','saddle','wings']
const files=await bundle(root,'index.html',dir+'/restore')
const index=files.find(f=>f.path==='index.html')!
const html=readFileSync(index.source,'utf8')
writeFileSync(index.source,html.replace('<head>',`<head><script>
  localStorage.setItem('dreamlands',${JSON.stringify(saves)}[new URLSearchParams(location.search).get('from')])
</script>`))
const {folder,results}=await batch('Reload journey',files,{width:960,height:540,timeoutSeconds:150},
  names.flatMap(name=>[
    {do:'goto',path:'index.html?from='+name},
    {do:'wait',expression:'window.__READY__ === true',timeoutMs:60000},
    {do:'eval',expression:`(()=>{
      const {game,state}=window.dreamlands
      return {position:game.sim.position.toArray(),travel:game.sim.snapshot(),hours:state.hours}
    })()`},
    {do:'key',action:'press',code:'Enter'},
    {do:'shot',name:name+'.png'},
  ]))
for(const name of names) {
  const group=results.splice(0,5)
  const {pose,travel,hours}=JSON.parse(saves[name])
  copyFileSync(folder+'/'+name+'.png',dir+'/'+name+'.png')
  assert.deepEqual(group.flatMap(r=>r.console??[]).filter(m=>['error','pageerror'].includes(m.type)),[])
  assert.deepEqual(group[2].value,{position:pose.position,travel,hours})
  console.log(name,travel.mode,pose.position)
}
