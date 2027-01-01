export const quality = {
  low:    { samples:0, moving:0, scale:2/3, pixels:2.1e6, lodScale:.6, density:.5, sun:1024, reach:220, water:.33, budget:600e6 },
  medium: { samples:2, moving:2, scale:.85, pixels:4e6, lodScale:.82, density:.75, sun:1536, reach:250, water:.4, budget:900e6 },
  high:   { samples:4, moving:2, scale:1, pixels:Infinity, lodScale:1, density:1, sun:2048, reach:280, water:.5, budget:1400e6 },
  ultra:  { samples:4, moving:4, scale:1, pixels:Infinity, lodScale:1.25, density:1, sun:4096, reach:350, water:1, budget:3000e6 },
}

export type Tier = keyof typeof quality
export type Quality = typeof quality[Tier]
export const tiers = Object.keys(quality) as Tier[]
export type Choice = 'auto' | Tier

// The driver reports binary GiB, a little short of the label (an 8 GB laptop
// card says 8585740288). The live byte limits are decimal.
export function capacity(bytes?: number): { ceiling: Tier; budget: number } {
  const gb = bytes === undefined ? 2 : Math.round(bytes / 2**30)
  if (gb < 2) return { ceiling:'low', budget:quality.low.budget }
  if (gb < 4) return { ceiling:'medium', budget:quality.medium.budget }
  if (gb < 8) return { ceiling:'high', budget:gb < 6 ? 1300e6 : 1800e6 }
  return { ceiling:'ultra', budget:gb < 12 ? quality.ultra.budget : 4500e6 }
}

export function hdrSamples(requested:number, support:{RGBA16F:number[]; D32F:number[]}) {
  return [4,2].find(n=>n<=requested && support.RGBA16F.includes(n) && support.D32F.includes(n)) ?? 0
}

export interface Card {
  name:string
  bytes?:number
}

export function drawingCard(renderer:string, adapters:import('../../electron/adapters.ts').Adapter[]):Card {
  const name=renderer.replace(/^ANGLE \([^,]+, /,'').split(/ \(0x| Direct3D|, (?:OpenGL|D3D|Vulkan)/i)[0]
  const vendor=/nvidia/i.test(name) ? 0x10de : /amd|radeon/i.test(name) ? 0x1002 : /intel/i.test(name) ? 0x8086 : undefined
  const id=/\(0x([\da-f]+)\)/i.exec(renderer)
  const sameVendor=adapters.filter(d=>!vendor || d.vendorId===vendor)
  const named=sameVendor.filter(d=>name.toLowerCase().includes(d.name.toLowerCase()))
  // On hybrid laptops ANGLE can use the other device after Chromium starts,
  // so the active flag may name the wrong chip or none of this maker.
  const active=sameVendor.filter(d=>d.active)
  const matches=id ? sameVendor.filter(d=>d.deviceId===parseInt(id[1],16))
    : named.length ? named : active.length || !vendor ? active : sameVendor
  // A driver update can leave several keys for one card. Any with the size will do.
  const one=matches.every(d=>d.vendorId===matches[0].vendorId && d.deviceId===matches[0].deviceId)
  const card=one ? matches.find(d=>d.bytes!==undefined) ?? matches[0]
    : matches.find(d=>d.active && named.includes(d))
  return card ? {name:card.name,bytes:card.bytes} : {name}
}

export interface Profile extends Card {
  width:number
  height:number
  ceiling:Tier
  tier:Tier
  median?:number
}

// Leave room for a loaded city and the next approach before allocating
// native-size targets. High has a second, two-sample colour surface.
function maximum(ceiling:Tier,bytes:number|undefined,pixels:number):Tier {
  const {budget}=capacity(bytes)
  while (ceiling==='high' || ceiling==='ultra') {
    const {sun,samples,moving,water}=quality[ceiling]
    const colour=12*(1+samples+(moving===samples ? 0 : 1+moving))
    const targets=pixels*(28+colour+24+8+8*water*water)+8*sun*sun
    if (targets+350e6<=budget) break
    ceiling=lower(ceiling)
  }
  return ceiling
}

export function profile(card:Card,width:number,height:number,previous?:Profile):Profile {
  const same=previous && previous.name===card.name && previous.bytes===card.bytes
  if (same && previous.width===width && previous.height===height) return previous
  const ceiling=same ? previous.ceiling : capacity(card.bytes).ceiling
  return {...card,width,height,ceiling,tier:maximum(ceiling,card.bytes,width*height)}
}

export function lower(tier:Tier) {
  return tiers[Math.max(0,tiers.indexOf(tier)-1)]
}

export function targetMs(card:Card) {
  return card.bytes!==undefined && card.bytes<2**31 ? 30 : 13
}

export function median(times:number[]) {
  return times.sort((a,b)=>a-b)[times.length>>1]
}

export function governor() {
  let elapsed=0, slow=0, fast=0
  let next:Tier|undefined
  const times:number[]=[], intervals:number[]=[]
  return (profile:Profile,covered:boolean,interval:number,ms?:number)=>{
    const {tier,ceiling}=profile
    if (!covered) {
      intervals.push(interval)
      if (ms!==undefined) times.push(ms)
      elapsed+=interval
    }
    let emergency=false
    if (elapsed>=3000 && intervals.length>=8) {
      const frame=median(intervals), target=targetMs(profile)
      // The animation clock includes vertical sync. A steady 60 Hz alone
      // says nothing about whether the card takes more than 13 ms.
      const cost=times.length ? median(times) : frame>=15 && frame<18 ? target : frame
      emergency=frame>40
      slow=cost>target || frame>1000/30+1 ? slow+1 : 0
      fast=cost<target*.68 && frame<18 ? fast+1 : 0
      elapsed=intervals.length=times.length=0
      const up=tiers[tiers.indexOf(tier)+1]
      if (emergency || slow>=2) next=lower(tier)
      else if (fast>=6 && tier!==maximum(ceiling,profile.bytes,profile.width*profile.height)) next=up
      else next=undefined
    }
    if (next && (covered || emergency) && next!==tier) return next
  }
}
