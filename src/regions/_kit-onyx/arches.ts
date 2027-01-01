import { type Onyx, gold, wall, trim, inlaid, shadow, ink, glass, sides, pose, arch } from './carving.ts'
import { god } from './mask.ts'
import { needle } from './roofs.ts'

export function arcade(m:Onyx,w:number,sy:number,h:number,d:number) {
  const r=w*.426,n=m.level>1?4:8
  for(const s of sides) m.at(pose(0,0,0,s<0?Math.PI:0),()=>{
    m.tympanum(wall,d/2,w,r,sy,h,sy+h+w*.095,n)
    m.reveal(r,sy,h,n,[[0,0],[0,d/2,ink],[.019*w,d/2+.12,trim],[.033*w,d/2+.115,gold],[.065*w,d/2,trim]])
    m.face(ink,[w/2,0,d/2],[w/2,0,-d/2],[w/2,sy+h+w*.095,-d/2],[w/2,sy+h+w*.095,d/2])
  })
  m.slab(trim,0,sy+h+w*.09,0,w+.18,.26,d+.38)
}

// Full-sized at a house, enlarged across the high road and reduced at the seven lodges.
export function portal(m:Onyx,open:boolean) {
  const l=m.level,n=[9,6,4,3][l],r=1.73,h=1.81,sy=3.03
  if(l===3&&!open) {
    m.box(inlaid,0,0,0,5.7,5.81,1.5)
    m.lancet(glass,0,0,.78,r,sy,h)
    m.panel(gold,0,5,.78,.81,.54)
    return
  }
  if(!open) {
    m.slab(inlaid,0,0,-.61,5.67,5.97,.63)
    for(const s of sides) {
      m.slab(ink,s*.81,0,-.22,1.606,3.07,.236)
      m.lancet(glass,s*.81,.18,-.096,.676,1.95,.724)
      if(l<2) {
        m.tree(s*.81,.346,-.04,.539,2.23,!l)
        m.panel(gold,s*1.52,.11,-.045,.059,2.78)
        m.oval(gold,s*.22,1.29,.031,.111,.137,.114)
      }
    }
    m.lotus(0,3.14,-.24,1.18)
  }
  m.tympanum(wall,.61,5.8,r,sy,h,5.922,n)
  m.reveal(r,sy,h,n,l>1?[[0,-.32],[0,.62,shadow],[.13,.69,gold],[.34,.59,trim]]:
    [[0,-.37],[0,.21,shadow],[.045,.26,gold],[.134,.26,trim],[.207,.126,wall],
      [.232,.628,ink],[.301,.691,trim],[.369,.689,gold],[.476,.791,trim],[.565,.62,ink]])
  m.slab(trim,0,5.848,0,6.214,.321,1.71)
  m.box(gold,0,5.884,.853,6.132,.072,.025)
  for(const s of sides) {
    const x=s*2.38
    m.slab(ink,x,-.065,.38,1.167,.85,1.79)
    m.slab(trim,x,.749,.38,1.234,.172,1.8)
    m.slab(wall,s*2.8,-.085,-.191,.442,6.093,1.63)
    m.pillar(x,.91,.89,.304,2.126)
    m.slab(trim,x,3.012,.618,1.118,.211,1.063)
    if(l<2) {
      m.flower(x,.42,1.295,.282,6)
      m.scroll(x,4.58,.697,.417)
      m.bow([.43*s,5.24],[1.53*s,6.54],[2.64*s,5.18],[1.78*s,5.31],.703,.066)
      m.bow([s*2.68,3.38],[s*2.35,4.55],[s*1.51,4.38],[s*.395,5.39],.797,.065)
      for(let i=0;i<5;i++) m.leaf(s*(.75+.34*i),5.286-.246*i,s*.322,.054,.811,.106)
    }
  }
  if(l<2) {
    const arc=arch(1.826,sy,1.947,n)
    m.line(arc,.29,.052)
    for(const s of sides) m.line([[s*1.826,.08],[s*1.826,sy]],.29,.054)
  }
  m.at(pose(0,open?5.692:5.333,.894,0,1.16),()=>god(m))
}

export function highGate(m:Onyx,k:number) {
  for(const s of sides) m.at(pose(0,0,s*.33,s>0?0:Math.PI,k),()=>portal(m,true))
  for(const s of sides) m.at(pose(s*k*2.54,k*6.12,0,0,k),()=>needle(m,.43,2.84))
}
