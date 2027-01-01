import { Matrix4 } from 'three'
import { build,grid,Parts,pose } from '../_kit-west/model.ts'
import { sides,tau } from '../_kit-west/plan.ts'
export { inputs } from '../_kit-west/model.ts'

const light=0xe3b271,shade=0xa3613a,shadow=0x75422b
export const bake=build(b=>{
  const gallery=new Parts(),frame=new Parts(),bays=[]
  gallery.box(shade,0,-.23,0,.81,3.43,.83)
  gallery.box(light,0,-.26,0,1.21,.69,1.13)
  gallery.box(light,0,2.61,0,1.21,.41,1.09)
  gallery.box(shade,0,3.02,0,1.8,.32,1.47)
  gallery.box(shadow,0,3.34,1.61,5.014,.24,4.77)
  gallery.box(light,0,3.58,1.62,5.011,.47,4.93)
  gallery.box(shade,0,3.74,-.86,4.994,.14,.18)
  frame.box(0,0,-.2,0,1.01,3.55,1.05)
  frame.box(0,0,3.34,1.61,5,.71,4.77)
  for(let j=0;j<12;j++) for(let k=0;k<4;k++) {
    const r=13+j*8,a=k*tau/4,y=4*j
    const at=(x:number,z:number)=>pose(0,y,0,a).multiply(pose(x,0,z))
    const border=new Parts()
    // The terrain supports the flags. Keep joints away from the changes of slope.
    const apron=new Parts()
    apron.box(light,r-.25,-.58,r-.25,5.9,.604,5.9)
    for(const s of sides) {
      const n=Math.max(1,Math.floor((r-9)/5))
      for(let i=0;i<n;i++) {
        const m=at(s*(10+i*5),r+.37)
        bays.push(m)
        b.solid.join(frame,m)
      }
      const run=r-10.2
      apron.box(0xcb8c51,s*(7+run/2),-.58,r-.25,run,.604,5.9)
      const w=r-4.6
      border.box(shade,s*(7.6+w/2),-.51,r+3.81,w,4.45,.72)
      border.box(light,s*(7.6+w/2),3.82,r+3.69,w,.32,.96)
    }
    b.join(border,pose(0,y,0,a))
    b.join(apron,pose(0,y,0,a))
  }
  b.repeat('galleries',gallery,bays)
  for(let k=0;k<4;k++) for(const s of sides) {
    const a=k*tau/4,x=s*9
    const gate=new Parts()
    gate.box(shade,x,-.44,111,2.6,7.17,3.3)
    gate.box(light,x,6.4,111,3.1,.77,3.8)
    gate.post(shadow,x,7.1,111,1.61,2.54,.23,4)
    const m=pose(0,48,0,a)
    b.join(gate,m);b.horizon.join(gate,m)
    b.solid.add(0,gate.pieces[0].clone().applyMatrix4(m))
  }
  // The Kran cuts the plateau outside the north gate. The way goes over on a stone bridge.
  b.floor(light,0,47.22,-120,12,.8,23)
  b.horizon.box(light,0,47.22,-120,12,.8,23)
  // Worn flags lie between two kerbs, no two courses alike.
  for(let j=0;j<17;j++) {
    const z=-130.8+j*1.35,n=5+j%3,cut=Array.from({length:n+1},(_,i)=>i&&i<n?10.2*(i/n-.5)+.5*(b.rng()-.5):10.2*(i/n-.5))
    for(let i=0;i<n;i++) b.box([light,0xcb8c51,0xd7a263][Math.floor(3*b.rng())],(cut[i]+cut[i+1])/2,47.9,z,
      cut[i+1]-cut[i]-.05,.135+.022*b.rng(),1.3)
  }
  for(const s of sides) {
    // A pierced parapet: plinth, squat balusters, a coping that hands have hollowed.
    b.solid.box(shade,s*5.7,48.02,-120,.6,1.12,22)
    b.box(shade,s*5.62,48.02,-120,.86,.24,22.4)
    b.box(light,s*5.7,48.98,-120,.92,.2,22.4)
    b.box(shade,s*5.7,48.86,-120,.68,.12,22.4)
    for(let j=0;j<32;j++) {
      const z=-109.75-j*.66
      if([-120.2,-114.5,-125.8].some(k=>Math.abs(z-k)<.62)) continue
      b.turn(light,s*5.7,48.26,z,[[.17,0],[.17,.08],[.1,.14],[.19,.33],[.11,.52],[.17,.6]],7)
    }
    for(const z of [-120.2,-114.5,-125.8]) b.box(shade,s*5.7,48.02,z,.8,1.05,.92)
    b.box(shade,s*6.02,47.05,-120,.5,.3,23)
    b.box(light,s*6.1,47.35,-120,.44,.62,23)
    for(let j=0;j<23;j++) b.box(shade,s*6.12,46.72,-109+-j*1,.42,.34,.4)
    for(const z of [-108.9,-131.1]) {
      b.floor(shade,s*5.7,47.5,z,1.3,2.35,1.3)
      b.box(light,s*5.7,49.85,z,1.56,.22,1.56)
      b.post(shadow,s*5.7,50.07,z,.82,.75,.1,4)
    }
  }
  for(const z of [-111.5,-129]) {
    b.floor(shadow,0,32,z,9,15.22,1.6)
    for(const [y,w] of [[32,11.6],[38.2,11.1]]) b.box(shade,0,y,z,w,.55,2.1)
  }
  // One round arch from pier to pier carries it, ringed with its voussoirs.
  const span=(u:number)=>-112.3-15.9*u
  const under=(u:number)=>38.5+8.3*Math.sqrt(Math.max(0,1-(2*u-1)**2))
  for(const s of sides) {
    b.add(light,grid(28,3,(u,v)=>{ const w=s>0?u:1-u; return [s*5.4,under(w)+(47.22-under(w))*v,span(w)] }))
    for(let j=0;j<21;j++) {
      const a=Math.PI*(j+.5)/21,z=-120.25+8.35*Math.cos(a),y=38.5+8.65*Math.sin(a)
      const stone=pose(s*5.44,y,z).multiply(new Matrix4().makeRotationX(Math.PI/2-a))
      b.box(j%2?shade:light,0,-.36,0,.5,j===10?.95:.74,1.14).applyMatrix4(stone)
    }
  }
  b.add(shadow,grid(28,4,(u,v)=>[-5.4+10.8*v,under(u),span(u)]))
  const water=new Parts()
  water.post(0x32486b,0,-.25,0,9,.43,9,48)
  b.effect('other-hour',water)
  b.ring(light,0,.113,0,9.04,.184,48)
})
