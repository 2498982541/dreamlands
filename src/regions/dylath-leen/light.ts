import type { Vec3 } from '../../core/frames.ts'

export const lamplight={ minX:-160, minZ:-28, span:350, side:500, low:0, high:40 }

// Positions of the flames for the runtime: 16 bits each for x, y, z and strength.
export function lanterns(lamps:readonly { at:Vec3; power:number }[]) {
  const data=new Uint16Array(lamps.length*4)
  for(const [i,{ at:[x,y,z],power }] of lamps.entries()) data.set([(x+200)*128,y*128+2048,(z+100)*128,power*1024],4*i)
  return new Uint8Array(data.buffer)
}
export function flames(bytes:Uint8Array) {
  const data=new Uint16Array(bytes.buffer,bytes.byteOffset,bytes.length/2)
  return Array.from({length:data.length/4},(_,i)=>({
    at:[data[4*i]/128-200,(data[4*i+1]-2048)/128,data[4*i+2]/128-100] as Vec3,power:data[4*i+3]/1024 }))
}
