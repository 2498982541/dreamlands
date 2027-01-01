import { type InstancedMesh, Matrix4, Sphere, Vector3 } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { glowing, shade } from '../_kit-west/live.ts'
import { count, gap, finish, pace, paths, lead } from './ritual.ts'

function file(m:Matrix4,i:number,s:number) {
  const {p,along}=paths[i]
  let j=1
  while(along[j]<s) j++
  const [x,y,z]=p[j-1],[a,b,c]=p[j]
  const f=(s-along[j-1])/(along[j]-along[j-1])
  const step=y>b&&j<p.length-1?.068:0
  return m.makeRotationY(Math.atan2(a-x,c-z)).setPosition(x+(a-x)*f,y+(b-y)*f+step,z+(c-z)*f)
}

export async function ceremony(rt:SiteRuntime) {
  const get=(name:string)=>rt.root.getObjectByName(name)!
  const dome=get('shantak-dome-polishedOnyx')
  const bell=get('hour-bell'),fire=get('ritual-fire'),stain=get('stain')
  const cloaks=get('masked-priest').children[0] as InstancedMesh
  const legs=get('stiff-gait').children[0] as InstancedMesh
  // The baked matrices start together at the origin. The moving file occupies
  // the entire route, including the drop into the lodges.
  cloaks.boundingSphere=legs.boundingSphere=new Sphere(new Vector3(0,6,-43),61)
  const flames=await shade(rt,'ritual-fire',glowing)
  const base=new Matrix4(),foot=new Matrix4(),swing=new Matrix4()
  const event=(name:string)=>rt.events.emit('event',{site:'inganok',name})
  let last=-1
  const off=rt.events.on('tick',({clock})=>{
    const t=clock.hours%1*120
    if(t===last) return
    const breath=clock.hours*120%47
    const push=Math.exp(-((breath-29)**2)*.46)+.63*Math.exp(-((breath-33)**2)*4)
    dome.scale.set(1+push*.041,1+push*.047,1-push*.036)
    dome.rotation.z=push*.046
    if(!rt.root.visible||!rt.root.parent!.visible) return
    if(t<last||!t) event('bell')
    if(t>=2&&last<2&&last>=0) event('priests-moving')
    if(t>=finish&&last<finish&&last>=0) event('stain')
    last=t
    bell.rotation.z=Math.sin(3*t)*.68*Math.exp(-.223*t)
    fire.visible=t<finish
    fire.scale.y=.38+.21*Math.sin(t*4.3)+.11*Math.sin(t*6.3)+1.02*Math.exp(-(t%13)*.55)
    stain.visible=t>finish||t<2
    let n=0
    for(let row=0;row<count;row++) {
      const distance=(t-2-row*gap)*pace
      if(distance<0) break
      for(let i=0;i<paths.length;i++) {
        const s=distance+paths[i].crest-lead
        if(s<0||s>=paths[i].length) continue
        file(base,i,s)
        cloaks.setMatrixAt(n,base)
        const phase=.51*Math.sin(s*4.36)
        for(let j=0;j<2;j++) {
          const sign=j?1:-1
          foot.makeTranslation(.115*sign,.924,0).multiply(swing.makeRotationX(phase*sign))
          legs.setMatrixAt(n*2+j,foot.premultiply(base))
        }
        n++
      }
    }
    cloaks.count=n
    legs.count=2*n
    if(n) void rt.gpu.queue.schedule(n*192,()=>{
      for(const mesh of [cloaks,legs]) {
        const matrix=mesh.instanceMatrix
        matrix.clearUpdateRanges()
        matrix.addUpdateRange(0,mesh.count*16)
        matrix.needsUpdate=true
      }
    })
  })
  return ()=>{off();flames()}
}
