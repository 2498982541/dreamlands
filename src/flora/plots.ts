import { DataArrayTexture, NearestFilter, RedFormat } from 'three'
import type { Resources } from '../render/resources.ts'
import { loadBinary } from '../stream/binary.ts'

// What is built on the open land, as bits of a quarter metre in tiles of 64 m. bake/plots.ts draws them.
export const plotSide=64, plotCells=256, plotStride=plotCells*plotCells/8
const span=5, wrap=(k:number)=>(k%span+span)%span

export const plotsGLSL=`
  uniform highp sampler2DArray plots;
  uniform ivec2 plotAt;
  bool builtOn(vec2 p) {
    ivec2 k=ivec2(floor(p*${(plotCells/plotSide).toFixed(1)})), tile=k>>8;
    if(any(greaterThan(abs(tile-plotAt),ivec2(2)))) return false;
    // GLSL leaves the remainder of a negative number open, and Vulkan cards answer differently.
    ivec2 s=(tile+${1000*span})%${span};
    k&=255;
    uint byte=uint(texelFetch(plots,ivec3(k.x>>3,k.y,s.x+${span}*s.y),0).r*255.+.5);
    return ((byte>>uint(k.x&7))&1u)!=0u;
  }`

async function open(gpu:Resources) {
  const buffer=await loadBinary('/plots/plots.bin'), count=new Int32Array(buffer,0,1)[0], head=new Int32Array(buffer,4,2*count)
  const index=new Map<number,number>(), key=(x:number,z:number)=>(z+4096)*8192+x+4096
  for(let i=0;i<count;i++) index.set(key(head[2*i],head[2*i+1]),4+8*count+i*plotStride)
  const bytes=new Uint8Array(buffer), data=new Uint8Array(span*span*plotStride)
  const texture=new DataArrayTexture(data,plotCells/8,plotCells,span*span)
  texture.format=RedFormat
  texture.minFilter=texture.magFilter=NearestFilter
  await gpu.texture(texture,data.byteLength)
  gpu.keep(()=>texture.dispose())
  const lies=new Array<number>(span*span).fill(-1), at={value:[1e6,1e6]}
  return {
    uniforms:{plots:{value:texture},plotAt:at},
    built(x:number,z:number) {
      const i=Math.floor(x/plotSide), j=Math.floor(z/plotSide), from=index.get(key(i,j))
      if(from===undefined) return false
      const k=Math.floor((z-j*plotSide)*4)*plotCells+Math.floor((x-i*plotSide)*4)
      return (bytes[from+(k>>3)]>>(k&7)&1)===1
    },
    move(x:number,z:number) {
      const i=Math.floor(x/plotSide), j=Math.floor(z/plotSide)
      if(at.value[0]===i && at.value[1]===j) return
      at.value=[i,j]
      let changed=false
      for(let b=j-2;b<=j+2;b++) for(let a=i-2;a<=i+2;a++) {
        const s=wrap(a)+span*wrap(b), from=index.get(key(a,b)) ?? 0
        if(lies[s]===from) continue
        lies[s]=from
        if(from) data.set(bytes.subarray(from,from+plotStride),s*plotStride)
        else data.fill(0,s*plotStride,(s+1)*plotStride)
        texture.addLayerUpdate(s)
        changed=true
      }
      if(changed) texture.needsUpdate=true
    },
  }
}
const opened=new WeakMap<Resources,ReturnType<typeof open>>()
export function plots(gpu:Resources) {
  if(!opened.has(gpu)) opened.set(gpu,open(gpu))
  return opened.get(gpu)!
}
