import { type Onyx, type Pt, gold, ink, trim, wall, shadow, curve, tau, sides, pose } from './carving.ts'

const {cos,sin}=Math
const shapes:Pt[][]=[
  [[.84,0],[.98,.17],[1.03,.33],[.99,.54],[.9,1.1],[.23,1.03],[.04,1.55]],
  [[.78,0],[1.12,.36],[1.02,.89],[.87,1.12],[.66,1.49],[.27,1.45],[.04,2.15]],
  [[.98,0],[1,.19],[.93,.46],[.81,.56],[.53,.81],[.13,.76],[.04,.98]],
  [[.94,0],[1.06,.17],[.99,.31],[.86,.47],[.61,.72],[.32,.64],[.04,1.29]],
]

// The gold runs on the valleys of the lobes, right out to the last course.
export function dome(m:Onyx,r:number,y:number,type:number,small=false) {
  const l=m.level,[a,b,c,d,e,f,g]=shapes[type]
  const k=(small?[4,3,2,1]:[7,5,3,2])[l]
  const p=[...curve(a,b,c,d,k),...curve(d,e,f,g,2*k).slice(1)]
  const ribs=small?8:16,n=(small?[24,16,8,6]:[64,48,24,12])[l]
  const shoulder=(j:number)=>p[j][0]
  const skin=(i:number,t:number,h:number)=>{
    const R=shoulder(i)*r*(1+.024*(.5-.5*cos(ribs*t)))+h
    return [R*sin(t),y+r*p[i][1],R*cos(t)] as const
  }
  m.patch(wall,n,3*k,(u,v)=>skin(Math.round(3*k*v),u*tau,0),.48)
  const base=a[0]*r
  m.turn(trim,0,0,[[y-r*.54,base*1.19],[y-r*.42,base*1.22],[y-r*.32,base],[y-.09*r,base],[y-.066*r,base*1.106],[y+.01*r,base]],n)
  if(l<3) {
    m.ring(gold,0,y-r*.082,0,base*1.13,r*.052,n)
    if(!small) m.ring(gold,0,y-r*.412,0,base*1.21,r*.043,n)
  }
  for(let j=0;j<ribs;j++) {
    const angle=tau*j/ribs
    if(l<(small?1:3)) m.patch(gold,1,3*k,(u,v)=>{
      const i=Math.round(3*k*v),dt=(u-.5)*(small?.059:.029+.013*l)/Math.max(.26,shoulder(i))
      return skin(i,angle+dt,r*(l>1?.02:.009))
    },.8)
    if(small||l>=2) continue
    m.at(pose(0,y,0,angle),()=>{
      m.lancet(shadow,0,-.329*r,base+.023,.112*r,.119*r,.108*r)
      if(l) return
      const warp=(x:number,v:number,h:number)=>{
        let i=1
        while(p[i][1]<v/r)i++
        const t=(v/r-p[i-1][1])/(p[i][1]-p[i-1][1])
        const a=x/r,R=r*(shoulder(i-1)*(1-t)+shoulder(i)*t)*(1+.024*(.5-.5*cos(a*ribs)))+h
        return [R*sin(a),v,R*cos(a)] as const
      }
      m.scroll(0,.018*r,.013*r,r*.172,warp)
      m.leaf(0,.063*r,0,.236*r,.014*r,.038*r,warp)
      m.lotus(0,-.32*r,base+.06,.14*r)
    })
  }
  m.point(0,y+(g[1]-.04)*r,0,r*(small?.37:.23))
}

export function needle(m:Onyx,r:number,h:number) {
  const l=m.level,n=[16,12,8,6][l]
  const path=l>1?[[0,1.18],[.48,.74],[.55,1.03],[.61,.62],[.78,.52],[.82,.65],[1,.067]]:
    [[0,1.22],[.075,1.24],[.12,.93],[.49,.8],[.52,1.15],[.54,1.15],[.575,.79],[.603,.71],
      [.76,.53],[.777,.69],[.807,.74],[.822,.58],[.854,.46],[.896,.24],[1,.054]]
  m.turn(trim,0,0,path.map(([y,w])=>[h*y,w*r]),n)
  if(l<3) {
    m.ring(gold,0,.525*h,0,r*1.18,h*.019,n)
    m.ring(gold,0,.792*h,0,r*.76,h*.018,n)
  }
  if(l<2) for(let i=0;i<8;i++) m.at(pose(0,0,0,i*tau/8),()=>{
    m.turn(wall,0,r*.92,[[h*.12,r*.12],[h*.41,r*.117],[h*.52,r*.28],[h*.56,r*.148],[h*.664,0]],6)
    m.turn(gold,0,.92*r,[[h*.63,r*.096],[h*.71,0]],5)
    m.lancet(shadow,.35*r,h*.17,.806*r,.208*r,.205*h,.086*h,3)
  })
  m.point(0,h*.96,0,r*.62)
}

export function roof(m:Onyx,type:number) {
  const l=m.level, stepped=type>=4
  if(!stepped) dome(m,5.23,2.52,type)
  else {
    for(let i=0;i<3;i++) {
      const w=12.51-i*2.33,y=i*1.61
      m.slab(i===1?ink:wall,0,y-.08,0,w,1.78,w-1,.18)
      if(l<3) m.box(gold,0,y+1.32,0,w+.12,.125,w-.875)
    }
    m.at(pose(0,4.56,0),()=>needle(m,2.05,type===4?16:10))
    if(type===5) for(const s of sides) m.at(pose(s*3.43,3.2,0),()=>needle(m,1.16,16))
  }
  for(const s of sides) for(const t of sides) {
    if(type===2&&s*t<0) continue
    m.at(pose(s*5.69,-.42,t*4.86),()=>{
      if(stepped||type===1&&t<0||type===3&&s>0) needle(m,1.15,stepped?9+2*t:11.5)
      else {
        m.turn(trim,0,0,[[0,1.22],[.86,1.29],[1.12,.97],[3.1,.88],[3.31,1.21],[3.51,1.16]],l<2?12:7)
        if(!l) for(let j=0;j<8;j++) m.at(pose(0,0,0,tau*j/8),()=>{
          m.lancet(shadow,0,1.19,.972,.272,1.13,.415)
          m.leaf(0,1.34,0,.9,1,.118)
        })
        dome(m,1.28,3.52,0,true)
      }
    })
  }
}
