import { type Onyx, type Body, type P, pose, sides, wall, flag, rough, trim, gold, ink, tau } from './carving.ts'

export function grade(m:Onyx,b:Body,x:number,z:number,y:number,w:number,d:number,rise:number,a=0,c=flag) {
  const mat=pose(x,y,z,a)
  m.at(mat,()=>{
    const left=-w/2,right=w/2
    const p:P=[left,0,0],q:P=[right,0,0],r:P=[right,rise,-d],s:P=[left,rise,-d]
    m.face(c,p,q,r,s)
    for(const sign of sides) {
      const u=sign*right
      const a:P=[u,0,0],e:P=[u,rise,-d]
      const f:P=[u,rise-2,-d],g:P=[u,-2,0]
      if(sign>0) m.face(rough,g,f,e,a)
      else m.face(rough,f,g,a,e)
    }
  })
  const cp=Math.cos(a),sp=Math.sin(a)
  const at=(u:number,v:number):P=>[x+cp*u-sp*v,y+rise*v/d,z-sp*u-cp*v]
  b.face([at(-w/2,0),at(w/2,0),at(w/2,d),at(-w/2,d)])
}
export function flight(m:Onyx,b:Body,x:number,z:number,y:number,w:number,d:number,rise:number,a=0) {
  const mat=pose(x,y,z,a),n=Math.round(rise/.18),h=rise/n,run=d/n
  m.at(mat,()=>{
    for(let i=0;i<n;i++) {
      const t=-(i+.5)*run,v=h*i
      m.slab(trim,0,v-.49,t,w,h+.49,run,.044)
      m.panel(ink,0,v+.021,t+.5*run+.004,w-.16,h*.39)
      b.box(0,v-.49,t,w,h+.49,run,mat)
    }
  })
}

export function balustrade(m:Onyx,length:number,slope:number) {
  const l=m.level
  for(const y of [0,.953]) {
    for(const side of sides) {
      const z=side*.193,x=side*length
      m.face(wall,[0,y,z],[x/2,y+x*slope/2,z],[x/2,y+x*slope/2+.195,z],[0,y+.195,z])
      m.face(wall,[-x/2,y-x*slope/2,z],[0,y,z],[0,y+.195,z],[-x/2,y-x*slope/2+.195,z])
    }
    m.patch(trim,1,1,(u,v)=>[(u-.5)*length,y+.195+slope*(u-.5)*length,(.5-v)*.386])
  }
  const n=Math.round(length/.871)
  for(let i=0;i<n;i++) {
    const x=(i+.5)*length/n-length/2
    m.box(ink,x,.185+x*slope,0,.164,.848,.219)
    if(l<2) for(const s of sides) {
      m.at(pose(x,x*slope,0,s<0?Math.PI:0),()=>{
        m.bow([-.43,.93-s*.43*slope],[-.29,.61],[0,.94],[0,.196],.126,.067)
        m.bow([.43,.93+s*.43*slope],[.29,.61],[0,.94],[0,.196],.126,.067)
        m.leaf(0,.33,0,.492,.143,.126)
      })
    }
  }
  m.slab(wall,-length/2,-.34-length*slope/2,0,.74,1.671,.74)
  const y=1.261-length*slope/2,x=-length/2
  m.slab(trim,x,y,0,.818,.138,.818)
  m.turn(gold,x,0,[[y+.12,.13],[y+.24,.24],[y+.39,.292],[y+.51,.244],[y+.71,.036]],l<2?24:8)
  if(l<2) for(let i=0;i<8;i++) m.at(pose(x,y,0,i*tau/8),()=>{
    m.bow([0,.172],[0,.281],[0,.437],[0,.68],0,.08,(x,v)=>[x,v,.314-2.55*(v-.39)**2],6,ink)
  })
  m.point(x,y+.646,0,.188)
}
