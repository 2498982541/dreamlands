import assert from 'node:assert/strict'
import { bundle, scratch } from '../../node/bundle.ts'
import { batch, nodeOnline, text } from '../../node/remote.ts'

// Frame times at 2560x1440 with the node to ourselves, at the places with the most in view.
const views={balcony:'view=0', bridge:'eye=0,3,-120&target=-6,7,0', street:'eye=-1,2.4,-22&target=0,1.4,20', market:'eye=2,3,-4&target=22,2,14',
  west:'eye=-60,7.6,-7.4&target=0,2,0', shrine:'eye=-49.5,40.4,33&target=20,30,60', altar:'eye=-49.5,40.4,33&target=-58,38.4,46', farms:'eye=64,-12.4,115.7&target=220,-22,100'}
async function timing() {
  const {graph,draw}=window.dreamlands, gl=graph.renderer.getContext(), pixel=new Uint8Array(4)
  const frame=()=>{ const at=performance.now(), report=draw(0); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel); return {ms:performance.now()-at,...report} }
  for(let i=0;i<60;i++) { frame(); await new Promise(requestAnimationFrame) }
  const runs=Array.from({length:200},frame), {triangles,calls}=runs[0], ms=runs.map(r=>r.ms).sort((a,b)=>a-b)
  return {median:+ms[100].toFixed(2),p99:+ms[198].toFixed(2),triangles,calls}
}
if(!await nodeOnline()) process.exit(3)
const page='tools/verify/ulthar/view.html', files=await bundle(process.cwd(),page,scratch+'/frames')
const {results}=await batch('Ulthar frames',files,{width:2560,height:1440,benchmark:true,timeoutSeconds:400},Object.values(views).flatMap(v=>[
  {do:'goto',path:`${page}?shot=ulthar&w=2560&h=1440&fov=62&${v}`}, {do:'wait',expression:'window.__READY__ === true',timeoutMs:120000},
  {do:'eval',expression:text(timing)},
]))
let over=0
for(const [i,name] of Object.keys(views).entries()) {
  const r=results[i*3+2].value as Awaited<ReturnType<typeof timing>>
  over+=Number(r.median>9||r.triangles>2.5e6||r.calls>800)
  console.log(name.padEnd(9),r)
}
assert.equal(over,0,'views over 9 ms, 2.5 M triangles or 800 calls')
