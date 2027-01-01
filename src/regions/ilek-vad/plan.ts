import { frameToLocal, localToFrame, mapToFrame } from '../../core/coordinates.ts'
import type { LightProfile, RealmStyle, TerrainPatch } from '../../core/site.ts'
import { docks } from '../../terrain/decks.ts'
import { clamp, mix, smooth } from '../../terrain/field.ts'

const dock=docks.get('ilek-vad')!
export const port={origin:dock.home.socket,yaw:Math.atan2(dock.dx,dock.dz)}
export const court=frameToLocal(port,mapToFrame('surface',.624,.4485,226))
export const basin={origin:localToFrame(port,[-400,0,100]),yaw:port.yaw}
export const heart=frameToLocal(basin,mapToFrame('surface',.609,.4325,-35))
export const twilight:LightProfile={
  name:'Twilight Sea',sky:true,sun:true,time:{mode:'fixed',hour:18.08},
  direct:0xfcb584,ambient:0x957aac,horizon:0xd694a2,hazeDistance:1650,
}
export const realm:RealmStyle={id:'sublime',inks:[0xaca8e3,0xffc879,0x7bcaca],paper:0xffefe0,shadowFloor:.042}
export const rim=222
export const incline=(z:number)=>z<=337 ? 1.15+(z-7)*218.85/330 : 220+(z-337)*2/43
export const street=(z:number)=>rim+4*clamp((z-400)/44)
export const fork=25, pier=1.7
export const bridge=(x:number)=>pier+19*smooth(Math.min((-x-52)/74,(235+x)/95))
export const cliffTop=(x:number)=>234+15*Math.sin(x*.033)+.00026*x*x+8*Math.cos(.071*x)

export const land:TerrainPatch={
  bounds:[-428,-52,408,630],priority:18,feather:24,
  sample(x,z,base) {
    const bank=street(z)
    const d=Math.max(Math.abs(x)-291,z-534)
    const shelf=mix(-19,bank-.5,smooth((z-324)/44))
    const edge=smooth((z-377)/8)
    let h=mix(shelf,bank-.25,edge)
    if(z>370 && Math.abs(x)<13) h=Math.min(incline(z)-.25,h)
    if(z>378 && z<404 && Math.abs(x)<13) h=222
    if(z>480 && z<517 && Math.abs(x)<15) h=226
    h=mix(h,base,smooth(Math.max(d/102,(-z+3)/43)))
    return {height:h,ground:d<5?'stone':'basalt',wetness:clamp(.35-.1*h),excluded:false}
  },
}
