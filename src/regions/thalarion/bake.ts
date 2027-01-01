import { Matrix4, Vector3 } from 'three'
import type { Bake } from '../../core/site.ts'
import { custom, emit, Form, horizon, pose, repeat, sides, tau } from '../_kit-coast/form.ts'
import { battlement, portal } from './akariel.ts'
import { bones } from './bones.ts'
import { sag, spread } from './pall.ts'
import { road, threshold } from './plan.ts'

export const inputs=['src/regions/_kit-coast/*.ts']
const zinc=0x707281, grey=0x666871, lead=0x414355

function needle() {
  const m=new Form('spire')
  m.turn(u=>u<.32?lead:u<.49?zinc:0x979ca9,0,0,[[-18,16],[16,15],[27,12],[31,12],[55,9],[57,10],[60,9],[87,4],[106,.06]],12)
  for(let i=0;i<12;i++) {
    const a=i*tau/12
    m.at(pose(0,0,0,a),()=>{
      m.rod(grey,[0,4,14.9],[0,39,10.9],1.9,1.7,5)
      m.rod(0xaaa8b3,[0,38,11.3],[0,84,4.6],1.8,.8,5)
      m.rod(zinc,[0,18,14.2],[0,37+i%2*4,13.4],2,.4,5)
    })
  }
  return m
}

function gallery() {
  const m=new Form('silent galleries')
  m.box(lead,0,-18,-9.5,32,83,19)
  m.box(0x222733,0,-7,.13,31.7,68,.62)
  for(const y of [-6,9,31,50,60]) m.box(grey,0,y,1,32,1.17,5)
  for(let i=0;i<4;i++) {
    const x=-12+i*8
    for(const s of sides) {
      m.box(zinc,x+s*3.3,-8,1.37,1.26,70,1.82)
      for(const [y,h] of [[-7,10],[10,16],[33,11],[51,5]]) {
        const color=i%2?0x76717a:0x746c70
        m.turn(color,x+s*2.84,2.76,[[y,.64],[y+.93,.64],[y+1.24,.45],[y+h,.42],[y+h+.4,.54]],7)
        m.tube(color,Array.from({length:7},(_,k)=>[x+s*(2.84-.075*k*k),y+h+.68*k,2.76]),()=>.44,6)
      }
    }
    m.rod(0x898693,[x,61,2.4],[x,69+i%2*3,2.4],1.23,.08,8)
  }
  return m
}

function bridges() {
  const m=new Form('span')
  for(const y of [16,60]) {
    for(const s of sides) {
      m.box(lead,s*17,y-18,0,4,39,8)
      for(const k of sides) m.patch(grey,24,1,(u,v)=>{
        const t=k===s?1-u:u
        return [s*15*Math.cos(t*1.57),y+(v?19:16*Math.sin(t*1.57)),k*4]
      })
      m.patch(lead,24,1,(u,v)=>[s*15*Math.cos(u*1.57),y+16*Math.sin(u*1.57),s*(4-8*v)])
      for(const k of sides) m.tube(0x88848a,Array.from({length:23},(_,i)=>[s*15*Math.cos(i/14),y+16*Math.sin(i/14),4*k]),()=>.64,7)
    }
    m.box(zinc,0,y+19,0,38,1.2,9.2)
    for(let i=-8;i<=8;i++) m.rod(grey,[2*i,y+20,3.6],[2*i,y+22.7,3.6],.36,.09)
  }
  return m
}

export const bake:Bake=async ctx=>{
  const {m,body}=portal()
  const rock=new Form('wall bodies'), outline=new Form('wonders')
  const wall=[], towers=[], street=[]
  const pavement=new Form('basalt flags'), rooves=new Form('friezes')
  emit(ctx,'akariel',m,[0,0,threshold])
  ctx.collider('vault',body.geometry().translate(0,0,threshold))
  const dice=outline.rand
  for(const s of sides) {
    for(let i=0;i<15;i++) {
      const t=Math.max(0,i-2), a=Math.atan(.118*t), x=(49+i*31.95)*s, z=threshold-1.89*t*t
      const matrix=pose(x,0,z,a*s,1.01/Math.cos(a),1,1)
      wall.push(matrix)
      rock.at(matrix,()=>rock.box(0,0,-29,-8.7,32,93,22))
      if(i%2===0 && i<=10) outline.at(matrix,()=>outline.box(grey,0,-21,-9,64,86,19))
    }
    for(let i=0;i<8;i++) {
      const z=152-32*i,y=road(z)
      street.push(pose(18*s,y,z,-s*tau/4))
      rock.box(0,25*s,y-12,z,19.8,78,32)
    }
    for(let i=0;i<56;i++) {
      const x=s*(37+(i%8)*33+dice()*16),z=134-52*Math.floor(i/8)-dice()*24
      // Thin ones beside stout ones, and some that have begun to lean.
      const w=.30+.46*dice()**1.7, h=2.5+dice()*3.3, lean=dice()<.34?.03+.07*dice():.012*dice(), to=dice()*tau
      const tower=pose(x,21,z,dice(),w,h,w)
      towers.push(new Matrix4().makeTranslation(x,21,z).multiply(new Matrix4().makeRotationAxis(new Vector3(Math.cos(to),0,Math.sin(to)),lean))
        .multiply(new Matrix4().makeTranslation(-x,-21,-z)).multiply(tower))
      rock.rod(0,[x,-10,z],[x,76,z],w*15,w*14,9)
      if(i%8===3) outline.rod(zinc,[x,12,z],[x,312,z],12,.52,4)
    }
    for(const [x,y,r] of [[54,66,14],[117,61,11],[210,63,18]]) {
      const a=s*x
      rooves.turn(zinc,a,150,[[22,r],[65,r],[y+10,r*1.1],[y+12,r],[y+15,r*.78],[y+17,r*.4],[y+19,.1]],12)
      for(let i=0;i<16;i++) {
        const t=tau*i/16,u=a+Math.sin(t)*r,v=150+Math.cos(t)*r
        rooves.rod(0x99919a,[u,60,v],[u,y+14,v],.73,.48)
        rooves.rod(0xb1a499,[u,y+13,v],[u,y+19,v],.53,.054)
      }
    }
  }
  repeat(ctx,'endless-wall',battlement(),wall,230)
  repeat(ctx,'spires',needle(),towers,190)
  repeat(ctx,'galleries',gallery(),street)
  emit(ctx,'crowned-roofs',rooves)
  const bridge=bridges()
  emit(ctx,'high-bridge',bridge,[0,31,0])
  emit(ctx,'lower-bridge',bridge,[0,road(94),94])
  const span=bridge.geometry()
  ctx.collider('arcs',span.clone().translate(0,31,0))
  ctx.collider('arcs',span.translate(0,road(94),94))
  for(let z=-64;z<204;z+=2) {
    const a=z+2,front=road(a)+.14,back=road(z)+.14
    for(let i=-7;i<7;i++) {
      const x=i*2.3
      const field=Math.abs(i+.5)>.75 ? [0x737682,0x787a81,0x70737d,0x787782] : [0x92909a,0x838693,0x868896,0x747886]
      const c=field[Math.floor(dice()*4)]
      pavement.face(c,[x,front,a],[x+2.288,front,a],[x+2.288,back,z+.012],[x,back,z+.012])
    }
    rock.face(0,[-15,front,a],[15,front,a],[15,back,z],[-15,back,z])
  }
  for(const s of sides) {
    pavement.box(grey,s*9.3,-9,218,13.6,10.14,28)
    rock.box(0,s*9.3,-9,218,13.6,10.14,28)
    pavement.box(zinc,s*15.36,1.14,217.91,1.46,.37,28)
    for(let j=0;j<5;j++) pavement.box(grey,s*15.5,1.51,205+6*j,1.23,1.45,1.23)
  }
  pavement.box(grey,0,-4,203.31,32,5.09,1.5)
  emit(ctx,'pier',pavement)
  ctx.collider('ramparts',rock.geometry())
  bones(ctx)
  horizon(ctx,outline)
  const clouds=new Form('thunderheads')
  // Drawn small, shown 22 times as large.
  clouds.patch(0xffffff,48,48,(u,v)=>{
    const x=(2*u-1)*spread/22,z=(2*v-1)*spread/22,r=Math.hypot(x,z)*22
    return [x,(8*Math.sin(x*.7)+6*Math.cos(z*.9+x*.3)-sag(r))/22,z]
  })
  custom(ctx,'pall',clouds)
  const mist=new Form('silver showers')
  for(const z of [-57,55]) {
    mist.patch(0xffffff,7,7,(u,v)=>[(u-.5)*12,39*v,(z+Math.cos(7*u)*6)/4])
  }
  custom(ctx,'silver-air',mist)
}
