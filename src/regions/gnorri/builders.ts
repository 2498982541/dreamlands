import { Color, Float32BufferAttribute } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { pose } from '../_kit-baharna/stone.ts'
import { levels } from '../sarnath/sculpture.ts'

const skin=new Color(0x4d7a78), fin=new Color(0x9db07a), hair=new Color(0x9a9678), gold=new Color(0xffde79)
// What the paint of the maze calls them.
const wet=8, web=9, lit=5

// Bent over the light in their hands, fins and long beards streaming behind them. See sculpt/builder.py.
export function builders(ctx:BakeContext) {
  const forms=levels('builder')
  for(const [name,g] of [['gnorri',forms[0]],['gnorri-far',forms[2]]] as const) {
    const part=g.attributes.color, n=part.count, colour=new Float32Array(3*n), uv=new Float32Array(2*n), c=new Color()
    for(let i=0;i<n;i++) {
      const [f,l,b]=[part.getX(i),part.getY(i),part.getZ(i)]
      c.copy(skin).lerp(fin,f).lerp(hair,b).lerp(gold,l).toArray(colour,3*i)
      uv[2*i+1]=32*(l>.5 ? lit : f>.5 ? web : wet)
    }
    g.setAttribute('color',new Float32BufferAttribute(colour,3))
    g.setAttribute('uv',new Float32BufferAttribute(uv,2))
    ctx.mesh({name,geometry:g,position:[0,0,0],ink:0,tone:1},{repeated:true,authored:true})
    ctx.place(name,[pose(0,0,0)])
  }
}
