import { type BakeContext } from '../../core/site.ts'
import { coronet } from './houses.ts'
import { ash, dark, half, shade, shell, sides, slate, Stone, surface, tau, white } from './stone.ts'
import { street, tower } from './plan.ts'

function slope(m:Stone,width:number,length:number,lift:number,depth:number,c:number) {
  const w=width/2
  m.face([-w,0,0],[w,0,0],[w,lift,-length],[-w,lift,-length],c)
  m.face([-w,-depth,0],[-w,lift-depth,-length],[w,lift-depth,-length],[w,-depth,0],ash)
  for(const s of sides) m.at(w*s,0,0,0,()=>{
    m.face([0,-depth*(s>0?1:0),0],[0,lift-depth*(s>0?1:0),-length],
      [0,lift-depth*(s>0?0:1),-length],[0,-depth*(s>0?0:1),0],shell)
  })
}

function gallery(m:Stone,flight:number) {
  // Each lancet rises from the local tread. The bank of openings winds
  // continuously upward with the walker.
  m.at(8,0,0,half,()=>{
    for(let j=-2;j<=2;j++) {
      const x=3.14*j,y=2.5+x*5/16
      if(flight===7 && j>=0) continue
      const short=flight===7 || flight===6&&j===2
      const h=short?1.17:3.36
      m.at(x,y,0,0,()=>{
        m.block(0,.81,.02,1.32,h,.18,dark)
        m.block(0,.93,.11,.77,h-.14,.1,slate)
        m.block(0,.66,.13,2.02,.23,.49)
        m.at(0,0,.09,0,()=>m.archivolt(.67,h+.81,.36,10,.31))
        m.patch(shade,8,1,(u,v)=>{
          const a=u*Math.PI
          return [-.69*Math.cos(a),h+.8+v*.69*Math.sin(a),.078]
        },slate)
        if(!short) {
          m.block(-1.55,-.61,.14,.61,6.51,.45,shell)
          m.block(-1.55,5.34,.21,.96,.46,.64)
        }
      })
    }
  })
  if(flight<6) {
    m.at(8.24,5.88,8,0,()=>slope(m,.69,16,5,.39,shell))
    m.at(8.2,6.46,8,0,()=>slope(m,.56,16,5,.57,slate))
    m.at(8.32,6.71,8,0,()=>slope(m,.89,16,5,.26,white))
  }
}

export function thapnen(ctx:BakeContext,solids:Stone) {
  const m=new Stone('Thapnen')
  for(const g of [solids,m]) g.at(tower[0],street,tower[2],0,()=>{
    g.block(0,0,0,16,40,16,ash)
    g.block(11,38.9,0,6,1.1,16)
    for(let j=0;j<8;j++) {
      g.at(0,5*j,0,half*j,()=>{
        if(j) g.block(11,-1,11,6,1,6)
        g.at(11,0,8,0,()=>slope(g,6,16,5,j?1:5,white))
        if(j<3) g.block(11,-5*j,-11,4.2,4.16+5*j,4.2,shell)
        if(j>=3) g.at(12.94,-15,-12.94,0,()=>{
          if(g===solids) g.block(0,0,0,1.32,19,1.32)
          else {
            g.block(0,0,0,1.87,.62,1.87,ash)
            g.lathe([[.61,.96],[.91,.96],[1.26,.78],[17.6,.61],[18.31,.87],[18.77,.94]],14)
            g.block(0,18.68,0,1.99,.36,1.99)
          }
        })
        if(g===solids) return
        gallery(g,j)
        for(const s of sides) g.at(11+s*2.76,.032,8,0,()=>slope(g,.48,16,5,1.19,ash))
        g.block(11,3.18,-11,4.68,.37,4.68,ash)
        g.block(11,3.55,-11,5.3,.61,5.3)
        g.block(13.93,4.23,-11,.33,.5,6.38,ash)
        g.block(13.94,4.73,-11,.56,.27,6.58)
        g.block(11,4.23,-13.94,6.18,.5,.31,ash)
        g.block(11,4.73,-13.97,6.29,.27,.5)
      })
    }
    g.block(11,39,11,6,1,6)
    for(let j=0;j<4;j++) g.at(0,40,0,half*j,()=>{
      for(const x of [-6.75,0]) {
        g.at(x,0,6.75,0,()=>{
          if(g===solids) g.block(0,0,0,1.49,10,1.49)
          else {
            g.block(0,0,0,1.92,.58,1.92,ash)
            g.lathe([[.58,.98],[.76,.94],[.96,.77],[6.18,.59],[6.38,.82],[6.73,.9]],16)
            g.block(0,6.71,0,1.96,.39,1.96)
          }
        })
      }
      if(g===m) for(const s of sides) g.at(s*3.375,0,6.75,0,()=>g.arch(6.75,7.1,2.59,10.23,1.48,16))
      g.block(0,10.23,6.75,13.52,.46,2.28)
      g.block(0,10.69,6.75,13.52,.73,1.92,ash)
      g.block(0,11.42,6.75,13.52,.31,2.43)
      g.block(6.75,10.22,6.75,2.67,1.53,2.67)
    })
    if(g===m) {
      g.at(0,40,0,Math.PI/4,()=>{
        g.lathe([[10.81,6.63],[11.29,6.33],[11.5,6.33],[11.76,6.79],[11.76,8.49],
          [11.39,8.49],[11.13,7.98],[10.81,6.63]],36,shell)
        g.lathe([[11.71,7.56],[12.32,7.52],[13.71,6.99],[15.11,5.88],[16.4,4.62],[16.68,4.2],
          [16.86,4.41],[17.19,4.41],[17.19,3.83],[16.39,3.76],[14.77,5.2],[12.76,6.36],[11.71,6.63]],36)
        coronet(g,9.55,11.73,4)
      })
    } else g.lathe([[51.68,7.56],[54.98,5.85],[57.16,4.45],[57.16,3.82],[51.68,6.61]],24)
  })
  ctx.mesh(surface('thapnen',m.geometry()))
}

export function citadel(ctx:BakeContext,solids:Stone) {
  const m=new Stone('the citadel')
  for(const g of [m,solids]) g.at(0,street,-76,0,()=>{
    g.block(0,0,0,49,10,41,shell)
    g.at(0,0,39,0,()=>slope(g,14,18.5,10,10,white))
    for(const s of sides) {
      g.block(s*15.76,0,23.13,17.48,10,5.26,shell)
      if(g===m) {
        for(let j=0;j<4;j++) {
          g.at(s*(9.52+j*4.17),0,25.77,0,()=>{
            g.block(0,.56,0,2.46,6.28,.14,slate)
            g.block(0,.58,.15,1.78,6.24,.19,ash)
            g.at(0,0,0,0,()=>g.archivolt(1.23,6.74,.45,9,.44))
          })
        }
        g.block(s*15.76,9.43,25.81,17.51,.55,1.14)
        g.block(s*15.76,.03,25.92,17.51,.73,.67,ash)
        g.at(s*6.74,.05,39,0,()=>slope(g,.52,18.5,10,.38,slate))
      }
    }
    if(g===m) {
      g.lathe([[10,9.84],[24,9.84],[24,0]],36,ash)
      for(let j=0;j<18;j++) g.at(0,0,0,tau*j/18,()=>{
        g.block(0,11.4,9.84,1.96,9,.2,slate)
        g.block(0,11.56,9.96,1.39,8.72,.17,0x574e53)
        g.block(0,12.14,10.03,.86,8,.06,0xffead4)
      })
    } else g.lathe([[10,10],[24,10],[24,0]],24)
    for(let i=0;i<18;i++) g.at(0,0,0,tau*(i+.5)/18,()=>{
      g.at(0,10,17.4,0,()=>{
        if(g===m) {
          g.block(0,0,0,2.64,.42,2.64,ash)
          g.lathe([[.41,1.27],[.61,1.27],[.85,1.02],[1.32,.95],[8.68,.8],[8.9,.94],
            [9.15,.91],[9.6,1.24],[9.8,1.31]],16)
          g.block(0,9.72,0,2.71,.43,2.71)
        } else g.block(0,0,0,2.1,14,2.1)
      })
      if(g===m) g.at(0,0,0,-Math.PI/18,()=>g.at(0,0,17.14,0,()=>g.arch(6.04,20.15,2.15,23.95,1.68,12)))
    })
    if(g===m) {
      g.lathe([[23.89,0],[23.89,18.58],[24.24,18.58],[24.5,18.04],[25,18.04],[25.23,18.78],[25.92,18.78],[25.92,0]],48)
      g.drum(25.92,14.28,10.51,30,true,true)
      g.dome(36.43,14.28,11.83,60,true)
      coronet(g,17.3,25.92,18)
      for(const s of sides) for(const t of sides) g.at(s*21.6,10,t*17.24,0,()=>{
        g.block(0,0,0,4.41,10.64,4.41)
        g.drum(10.64,2.03,3.69,8,false,true)
        g.dome(14.33,2.03,2.66,15,true)
      })
    } else {
      g.lathe([[23.89,0],[23.89,18.7],[25.92,18.7],[25.92,14.6],[36.48,14.6],[45,10],[48.3,0]],32)
      for(const s of sides) for(const t of sides) g.block(s*21.6,10,t*17.24,4.41,17,4.41)
    }
  })
  ctx.mesh(surface('citadel',m.geometry()))
}
