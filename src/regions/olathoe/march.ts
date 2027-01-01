import { Float32BufferAttribute } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { pass } from './plan.ts'
import { custom, shade, sides, Stone } from './stone.ts'

export function march(ctx:BakeContext) {
  const rng=random('Inutos')
  const m=new Stone('a silent invasion')
  // The local origin of each marcher is packed in uv. All members advance
  // on the same traverse and vanish into the folds at its ends.
  const data:number[]=[]
  for(let i=0;i<72;i++) {
    const d=155+4.99*i+rng()*2, x=(rng()-.5)*2.4
    m.lathe([[.12,.34],[.36,.33],[.85,.39],[1.08,.31],[1.2,.12],[1.2,0]],9,i%4?0x62554a:0x89754b)
    m.oval(shade,0,1.18,0,.217,.267,.237,8,0x3f3940)
    m.oval(shade,0,1.15,.16,.161,.159,.1,7,0xcbab72)
    for(const s of sides) {
      m.block(.16*s,0,.047*s,.17,.32,.26,0x38313c)
      m.at(.33*s,.61,.11,0,()=>m.lathe([[0,.087],[.45,.123],[.53,0]],6,0x967848))
    }
    m.at(.32,.52,.27,0,()=>{
      m.lathe([[0,.032],[1.31,.042],[1.52,.13],[1.55,0]],7,0x523d37)
      m.lathe([[1.5,.12],[1.78,.163],[2.21,0]],6,0xff3000)
    })
    data.push(d,x)
  }
  const g=m.geometry(),n=g.attributes.position.count/72
  g.setAttribute('uv',new Float32BufferAttribute(Array.from({length:n*72*2},(_,i)=>data[2*Math.floor(i/(2*n))+i%2]),2))
  custom(ctx,'inutos',g)
  // A second, spatially indexed row provides positions for the flame haloes.
  const positions=new Float32Array(4*72)
  for(let i=0;i<72;i++) {
    const d=data[2*i]
    positions.set([d,data[2*i+1],pass(d).x,pass(d).y],4*i)
  }
  ctx.texture('march',144,2,new Uint8Array(positions.buffer))
}
