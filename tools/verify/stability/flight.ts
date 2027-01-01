import assert from 'node:assert/strict'
import { copyFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { bundle, scratch } from '../../node/bundle.ts'
import { batch, nodeOnline, text } from '../../node/remote.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import type { Mesh } from 'three'
import type { SurfaceMaterial } from '../../../src/render/material.ts'
import { town } from '../../../src/regions/ulthar/plan.ts'
import { docks } from '../../../src/terrain/decks.ts'

const courses = {
  wood: [-921,37,2988, .69], plains: [-1110,23,3867, 2.83],
  coast: [-749,7,4854, -2.57], sentinels: [-243,63, -6625,0],
  inganok: [468,1.15,-4253, -.2], quarry: [354,321,-5412, .87],
  celephais: [...docks.get('celephais')!.point(14,-22,1.15),-2.12],
}

// Capture what reached the display. Use the middle picture as the reference for
// both differences so that a moving edge cannot turn into two different pixels.
async function flight({course:[x,h,z,yaw],lighting}:{course:number[];lighting:boolean}) {
  const {game,draw,graph,eye,camera,scene}=window.dreamlands
  const {sim,chase,stream}=game!
  const {renderer,buffers}=graph, gl=renderer.getContext() as WebGL2RenderingContext
  const {width:w,height:t}=buffers.visibility, size=w*t
  const rgba=new Uint8Array(size*4), tmp=new Float32Array(size*4), ids=new Uint32Array(tmp.buffer)
  function capture() {
    const tone=new Float32Array(size), depth=new Float32Array(size), id=new Uint32Array(size)
    gl.readPixels(0,0,w,t,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
    for(let i=0;i<size;i++) tone[i]=.2126*rgba[i*4]+.7152*rgba[i*4+1]+.0722*rgba[i*4+2]
    renderer.setRenderTarget(buffers.visibility)
    gl.readBuffer(gl.COLOR_ATTACHMENT1)
    gl.readPixels(0,0,w,t,gl.RGBA,gl.FLOAT,tmp)
    for(let i=0;i<size;i++) depth[i]=tmp[i*4]
    gl.readBuffer(gl.COLOR_ATTACHMENT0)
    gl.readPixels(0,0,w,t,gl.RGBA_INTEGER,gl.UNSIGNED_INT,ids)
    for(let i=0;i<size;i++) id[i]=ids[i*4]
    renderer.setRenderTarget(null)
    if(gl.getError()) throw Error('GPU readback failed')
    return {tone,depth,id,world:camera.matrixWorld.clone().setPosition(eye),projection:camera.projectionMatrix.clone()}
  }
  type Shot=ReturnType<typeof capture>
  function difference(a:Shot,b:Shot) {
    const m=b.world.clone().invert().multiply(a.world).elements
    const p=a.projection.elements, q=b.projection.elements
    const delta=new Float32Array(size).fill(NaN)
    let valid=0, over=0, squared=0
    for(let row=0,i=0;row<t;row++) for(let col=0;col<w;col++,i++) {
      const d=a.depth[i]
      if(!d) continue
      const x=((col+.5)*2/w-1+p[8])*d/p[0], y=((row+.5)*2/t-1+p[9])*d/p[5]
      const r=-m[2]*x-m[6]*y+m[10]*d-m[14]
      const u=((m[0]*x+m[4]*y-m[8]*d+m[12])*q[0]/r+1-q[8])*w*.5-.5
      const v=((m[1]*x+m[5]*y-m[9]*d+m[13])*q[5]/r+1-q[9])*t*.5-.5
      if(u<0||v<0||u>=w-1||v>=t-1) continue
      const j=Math.round(v)*w+Math.round(u)
      if(a.id[i]!==b.id[j]||Math.abs(b.depth[j]-r)>.01+.01*r) continue
      const k=Math.floor(v)*w+Math.floor(u), f=u%1,g=v%1,c=b.tone
      const e=(1-g)*((1-f)*c[k]+f*c[k+1])+g*((1-f)*c[k+w]+f*c[k+w+1])-a.tone[i]
      delta[i]=e
      valid++
      squared+=e*e
      if(Math.abs(e)>12) over++
    }
    return {delta,valid,over,percent:100*over/valid,rms:Math.sqrt(squared/valid)}
  }
  sim.frame='surface'
  const results=[]
  for(const altitude of lighting ? [0] : [0,200,1500,4000]) {
    const p=sim.position.set(x,h+altitude,z)
    sim.mode=altitude?'free':'walk'
    sim.yaw=sim.facing=yaw
    sim.pitch=altitude ? -.68 : -.16
    sim.settings.travel.free=!!altitude
    const speed=altitude ? 55 : 3.2, slope=altitude ? sim.pitch : 0
    sim.velocity.set(-Math.sin(yaw)*Math.cos(slope),Math.sin(slope),-Math.cos(yaw)*Math.cos(slope)).multiplyScalar(speed)
    game!.reset()
    for(let i=0;i<120;i++) chase.step(sim,true)
    graph.setSize(320,180)
    // A teleport invalidates the planting rings. Wait on the work itself,
    // independent of how many cells fit in each frame's CPU budget.
    let frames=0
    do {
      draw(0)
      frames++
      await new Promise(done=>setTimeout(done,0))
    } while(frames<18 || stream.entries.some(e=>e.stream.pending) || graph.gpu.queue.pendingCount ||
      altitude<338 && scene.children.some(o=>o.userData.planting))
    graph.setSize(w,t)
    for(let i=0;i<(lighting?48:8);i++) draw(0)
    draw(0)
    gl.readPixels(0,0,w,t,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
    const held=rgba.slice()
    draw(0)
    gl.readPixels(0,0,w,t,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
    let crawl=0
    for(let i=0;i<rgba.length;i+=4)
      if(held[i]!==rgba[i]||held[i+1]!==rgba[i+1]||held[i+2]!==rgba[i+2]) crawl++
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))
    const costs=[]
    const from=p.clone()
    for(let i=0;i<48;i++) {
      const start=performance.now()
      draw(1/60)
      if(i>=16) costs.push(performance.now()-start)
    }
    function sample(step:()=>ReturnType<typeof draw>) {
      const a=capture()
      const stats=step(), b=capture()
      step()
      const c=capture()
      const previous=difference(b,a), {delta,...next}=difference(b,c)
      let reversals=0
      for(let i=0;i<size;i++) if(Math.abs(delta[i])>12 && Math.abs(previous.delta[i])>12 && previous.delta[i]*delta[i]>0) reversals++
      return {...next,reversals,triangles:stats.triangles}
    }
    const walk=sample(()=>draw(1/60))
    window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))
    let turn
    if(lighting) {
      game!.reset()
      const rotate=()=>{
        sim.yaw+=.0015
        chase.step(sim,true)
        return draw(0)
      }
      for(let i=0;i<48;i++) rotate()
      turn=sample(rotate)
    }
    results.push({altitude,...walk,crawl,metres:p.distanceTo(from),median:costs.sort((a,b)=>a-b)[16],turn})
  }
  return results
}

// Only the check replaces the final pigment. Keep all deformation, clipping,
// shading coordinates and light taps identical to the player's view.
async function cascadePicture() {
  const {graph,scene,draw}=window.dreamlands
  const paints=new Map<SurfaceMaterial,string>()
  scene.traverseVisible(o=>{
    const mesh=o as Mesh
    if(!mesh.isMesh) return
    const m=mesh.material as SurfaceMaterial
    if(!m.fragmentShader.includes('DREAM_LIGHT') || paints.has(m)) return
    paints.set(m,m.fragmentShader)
    m.fragmentShader=m.fragmentShader.replace('vec3 c=surface();',`
      vec3 w=shadowWeights(vView);
      vec3 base=vec3(.37)*(1.-dot(w,vec3(1.)))+w*.78+.06;
      vec3 c=base*(.15*occlusion()+.85*sunlit(vView,normalize(vNormal)));`)
    m.needsUpdate=true
  })
  draw(0)
  const image=await new Promise<Blob>(done=>graph.renderer.domElement.toBlob(b=>done(b!),'image/jpeg',.97))
  for(const [m,source] of paints) {
    m.fragmentShader=source
    m.needsUpdate=true
  }
  return image
}

export async function flights(names:string[]) {
  const lighting=names.includes('--cascades')
  names=names.filter(n=>n!=='--cascades')
  if(!await nodeOnline()) process.exit(3)
  const dir=scratch+'/stability'
  mkdirSync(dir,{recursive:true})
  const files=await bundle(process.cwd(),'index.html',dir+'/bundle')
  const routes=lighting ? {...courses,ulthar:[...localToFrame(town,[1,.17,-40]),town.yaw+Math.PI]} : courses
  const selected=Object.entries(routes).filter(([key])=>!names.length||names.includes(key))
  assert.ok(selected.length)
  const unstable:string[]=[]
  // Allow for a cold start and texture uploads within the node's lease.
  for(let at=0;at<selected.length;at+=4) {
    const paths=selected.slice(at,at+4)
    const {folder,results}=await batch('Stability',files,{width:2560,height:1440,timeoutSeconds:115},[
      {do:'goto',path:'index.html'},
      {do:'wait',expression:'window.__READY__ === true',timeoutMs:60000},
      {do:'eval',expression:'window.requestAnimationFrame=()=>0;true'},
      {do:'key',action:'press',code:'Enter'},
      ...paths.flatMap(([name,course])=>[
        {do:'eval',expression:text(flight,{course,lighting})},
        ...lighting ? [{do:'save',name:name+'.jpg',expression:text(cascadePicture)}] : [],
      ]),
    ])
    const errors=results.flatMap(r=>r.console??[]).filter(m=>m.type==='error'||m.type==='pageerror')
    assert.deepEqual(errors,[])
    for(const [i,[name]] of paths.entries()) {
      const frames:Awaited<ReturnType<typeof flight>>=results[4+i*(lighting?2:1)].value
      if(lighting) copyFileSync(folder+'/'+name+'.jpg',dir+'/'+name+'-cascades.jpg')
      console.table(frames.map(r=>({name,...r})))
      writeFileSync(dir+'/'+name+'.json',JSON.stringify(frames))
      for(const r of frames) {
        assert.ok(r.valid>10000 && r.metres>0)
        if(r.turn) assert.ok(r.turn.valid>10000 && Number.isFinite(r.turn.rms))
        if(r.crawl) unstable.push(name+' '+r.altitude+'m, static pixels changed '+r.crawl)
      }
    }
  }
  assert.deepEqual(unstable,[])
}
