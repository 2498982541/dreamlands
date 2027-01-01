import assert from 'node:assert/strict'
import { globSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import type { BufferGeometry, Mesh } from 'three'
import { distances, displays } from '../../../src/regions/_lab-materials/site.ts'
import { arrayUnits, names, materials, type MaterialName } from '../../../src/render/material-layout.ts'
import type { SurfaceMaterial } from '../../../src/render/material.ts'
import { batch, nodeOnline } from '../../node/remote.ts'
import { bundle, scratch } from '../../node/bundle.ts'
import { capture } from '../stability/paths.ts'
import { measure, type Capture } from '../stability/metric.ts'

const width=768, height=432, steps=4
const root='build/assets/materials/', out=scratch+'/materials'
const disk=globSync(root+'**/*',{withFileTypes:true}).filter(entry=>entry.isFile())
  .reduce((sum,f)=>sum+statSync(f.parentPath+'/'+f.name).size,0)
for (const bc of [true,false]) {
  let high=0,low=0
  for (const name of names) {
    const {top,tail}=arrayUnits(name,bc)
    low+=tail.bytes
    for (const unit of [...top,tail]) high+=unit.bytes
  }
  console.log(bc?'BC7':'RGBA',{high,low})
  assert.ok(high<=190e6 && low<=50e6)
}
console.log({disk})
assert.ok(disk<=320e6)

// Compare a whole tile with its neighbours. Regular courses can score highly,
// so use this to locate suspect repeats in the pictures, never as a pass mark.
function repeat({tone,width:w,height:h}:Capture,tile:number) {
  const n=Math.round(tile)
  if (n<2) return null
  function variation(step:number) {
    let sum=0
    for (let y=0;y<h-step;y+=2) for (let x=0;x<w-step;x+=2) {
      const i=x+y*w
      sum+=(tone[i]-tone[i+step])**2+(tone[i]-tone[i+w*step])**2
    }
    return sum/(Math.ceil((w-step)/2)*Math.ceil((h-step)/2))
  }
  const delta=Math.max(1,Math.round(.2*tile))
  return 1-2*variation(n)/(variation(n-delta)+variation(n+delta))
}

async function sweep(distance:number,items:typeof materials,steps:number) {
  const {eye,stream,graph,draw}=window.dreamlands
  const board=stream.root.getObjectByName(Object.keys(items)[0])!
  const pieces=board.children as Mesh<BufferGeometry,SurfaceMaterial>[]
  const start=eye.clone(), pictures:Blob[]=[], rows=[]
  const scale=2*distance/(graph.projection.elements[5]*graph.buffers.visibility.height)
  for (const [name,{layer,metres}] of Object.entries(items)) {
    for (const piece of pieces) piece.material.uniforms.sampleLayer.value=layer
    eye.copy(start)
    draw(0)
    pictures.push(await new Promise<Blob>(done=>graph.renderer.domElement.toBlob(b=>done(b!),'image/jpeg',.95)))
    let a=capture()
    const peak=repeat(a,metres/scale)
    for (let step=1;step<=steps;step++) {
      eye.x+=.26*scale
      eye.y+=.11*scale
      draw(0)
      const b=capture()
      rows.push({name,distance,step,repeat:peak,...measure(a,b)})
      a=b
    }
  }
  const report=new Blob([JSON.stringify(rows)])
  return new Blob([new Uint32Array([report.size,...pictures.map(pic=>pic.size)]),report,...pictures])
}

if (!await nodeOnline()) process.exit(3)
mkdirSync(out,{recursive:true})
const files=await bundle(process.cwd(),'index.html',out+'/bundle')
const {folder,results}=await batch('Material panels',files,{width,height,timeoutSeconds:600},
  distances.flatMap(distance=>[
    {do:'goto',path:'index.html?shot=_lab-materials&view='+displays.findIndex(v=>v.distance===distance)},
    {do:'wait',expression:'window.__READY__===true',timeoutMs:120000},
    {do:'save',name:distance+'.bin',expression:`(()=>{
      const {eye,camera}=window.dreamlands,Vector3=eye.constructor,Matrix4=camera.matrixWorld.constructor
      ${capture}
      ${measure}
      ${repeat}
      return (${sweep})(${distance},${JSON.stringify(materials)},${steps})
    })()`},
  ]))
const errors=results.flatMap(r=>r.console ?? []).filter(m=>['error','pageerror'].includes(m.type))
assert.deepEqual(errors,[])
type Row=ReturnType<typeof measure>&{name:MaterialName;repeat:number|null}
const failures:Row[]=[]
for (const distance of distances) {
  const data=readFileSync(folder+'/'+distance+'.bin')
  let offset=(names.length+1)*4
  function read(index:number) {
    return data.subarray(offset,offset+=data.readUInt32LE(4*index))
  }
  const rows:Row[]=JSON.parse(read(0).toString())
  writeFileSync(out+'/'+distance+'.json',JSON.stringify(rows,null,2))
  for (const [i,name] of names.entries()) writeFileSync(out+'/'+name+'-'+distance+'.jpg',read(i+1))
  assert.equal(rows.length,steps*names.length)
  for (const field of ['displacement','contrast','drift','repeat'] as const) {
    const worst=rows.reduce((a,b)=>(a[field] ?? 0)>(b[field] ?? 0)?a:b)
    console.log(distance,field,worst.name,worst[field])
  }
  for (const r of rows)
    if (!(r.count>=1000 && r.displacement<=.35 && r.drift<=1.5 &&
      [r.displacement,r.drift,r.contrast].every(Number.isFinite))) failures.push(r)
}
console.log(out)
assert.deepEqual(failures,[])
