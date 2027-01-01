import type { Matrix4 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { custom } from '../_kit-coast/form.ts'
import { Onyx, Body, emit, copies, gold, light, rough, glass, trim, wall, ink, inlaid, pose, sides, tau, polar } from '../_kit-onyx/carving.ts'
import { flight, grade } from '../_kit-onyx/road.ts'
import { arcade } from '../_kit-onyx/arches.ts'
import { dome, needle } from '../_kit-onyx/roofs.ts'
import { shrine, temple } from './plan.ts'

const half=Math.PI/16,r=24,rim=r/Math.cos(half),span=2*r*Math.tan(half),height=20

function side(m:Onyx,door:boolean) {
  const l=m.level,n=l<2?9:5
  m.tympanum(inlaid,0,span,3.43,11.83,4.36,18.77,n)
  m.lancet(ink,0,0,-.391,3.44,11.83,4.37,n)
  m.reveal(3.43,11.83,4.36,n,[[0,-.42],[0,.07,ink],[.18,.24,gold],[.41,.37,trim],[.64,.08,wall]])
  m.slab(trim,0,18.562,0,span+.117,.593,1.68)
  m.slab(inlaid,0,19.07,0,span+.195,.671,1.981)
  m.box(gold,0,19.627,1.043,span+.44,.162,.18)
  for(let i=-4;i<=4;i++) m.panel(gold,i*.994,19.116,1.025,.242,.396)
  for(const s of sides) {
    const x=s*(span/2-.42)
    m.slab(trim,x,0,0,.538,18.654,.686)
    m.panel(gold,x,.12,.357,.126,18.28)
    if(l<=1) m.flower(s*3.11,16.964,.064,.942,7)
  }
  if(door) {
    m.lancet(glass,0,0,-.36,2.66,5.81,3.47,n)
    m.lancet(ink,0,.03,-.331,1.699,4.47,2.238,n)
    m.reveal(2.66,5.81,3.47,n,[[0,-.364],[.093,.21,gold],[.22,.31,trim],[.46,-.21,wall]])
    for(const s of sides) {
      m.pillar(s*3.073,0,.329,.328,5.91)
    }
    m.tree(0,10.02,-.337,1.93,5.771)
  } else m.tree(0,1.02,-.288,2.774,14.23)
}

function brazier(m:Onyx) {
  for(let j=0;j<3;j++) {
    const a=tau*j/3
    m.rod(gold,polar(1.19,a),polar(.396,a,1.78),.171,.093)
  }
  m.turn(trim,0,0,[[.154,.683],[.413,.738],[.61,.464],[1.56,.391],[1.842,.733],[2.237,1.381],[2.552,1.494],[2.58,0]],16)
  m.ring(gold,0,2.312,0,1.535,.217)
}

function tower(ctx:BakeContext) {
  const m=new Onyx(1),bell=new Onyx()
  const y=shrine+23.14
  m.turn(trim,0,0,[[-.61,7.93],[.26,7.86],[.59,7.17],[.72,0]],24)
  m.ring(gold,0,.22,0,7.923,.215,24)
  for(let i=0;i<8;i++) m.at(pose(0,.592,0,i*tau/8),()=>{
    m.pillar(2.405,0,5.796,.518,9.24)
    m.at(pose(2.405,9.08,5.796),()=>needle(m,.53,4.988))
    m.at(pose(0,6.341,5.796),()=>arcade(m,4.81,1.147,1.683,.645))
  })
  dome(m,6.946,12.673,3)
  m.turn(ink,0,0,[[8.78,.149],[11.02,.253],[11.15,6.11],[11.33,6.283]],24)
  emit(ctx,'belfry',m,[0,y,temple])
  bell.turn(gold,0,0,[[-5.86,2.26],[-5.726,2.453],[-5.514,2.408],[-5.344,2.071],
    [-4.721,1.757],[-3.187,1.468],[-1.974,1.391],[-1.57,1.274],[-1.281,.87],[-1.208,.506],[-1.036,.341],[.17,.209]],36)
  bell.turn(ink,0,0,[[-2.033,0],[-3.392,1.18],[-5.251,1.49],[-5.861,2.26]],32)
  for(const [y,r] of [[-5.48,2.37],[-4.81,1.927],[-1.951,1.446]]) bell.ring(light,0,y,0,r,.175,32)
  bell.rod(ink,[0,-2,0],[0,-6,0],.15)
  bell.oval(gold,0,-6.03,0,.41,.52,.41,12)
  emit(ctx,'hour-bell',bell,[0,y+9,temple])
}

export function sanctuary(ctx:BakeContext,b:Body) {
  const stairs=new Onyx(),m=new Onyx()
  flight(stairs,b,0,-40,0,19.92,32,shrine)
  for(const s of sides) {
    grade(stairs,b,s*32.48,-40,0,45.04,32,shrine,0,rough)
    for(let i=0;i<4;i++) {
      const y=3.6*i,z=-44-i*8,x=s*11.94
      stairs.slab(wall,x,y-.66,z,3.544,5.82,8.164,.14)
      stairs.slab(trim,x,y+5.12,z,3.864,.414,8.343,.1)
      stairs.slab(inlaid,x,y+.21,z+4.196,2.86,4.796,.327)
      stairs.tree(x,y+.404,z+4.411,1.13,4.038,false)
      b.box(x,y-.63,z,3.62,6.15,8.05)
      stairs.point(x,y+5.51,z+3.435,.781)
    }
  }
  grade(stairs,b,0,-72,shrine,110,78,0)
  emit(ctx,'shrine-ascent',stairs)

  m.at(pose(0,0,0,half),()=>{
    m.turn(wall,0,0,[[-.63,rim-.532],[.92,rim-.53],[height-.28,rim-.53],
      [height-.1,rim+1.164],[height+.242,rim+.97],[height+.35,rim-.627],[height+1.847,17.81],
      [height+2.733,10.55],[height+3.062,7.63],[height+3.062,0]],16)
  })
  const doors:Matrix4[]=[],panels:Matrix4[]=[],fires=[],flames=new Onyx()
  for(let j=-7;j<=8;j++) {
    const a=tau*j/16
    const place=pose(r*Math.sin(a),shrine,temple+r*Math.cos(a),a)
    ;(Math.abs(j)<=3?doors:panels).push(place)
    if(j%2) {
      const x=21.346*Math.sin(a),z=21.346*Math.cos(a)
      fires.push(pose(x,shrine+20.63,temple+z,a))
      for(let i=-1;i<=1;i++) flames.turn(i?gold:light,x+i*.59,z,[[0,.443],[.89,.794],[2.1,.427],[i?3.82:5.8,0]],9)
    }
    m.at(pose(0,0,0,a),()=>{
      m.box(gold,0,20.24,25,.179,.065,1.083)
      m.rod(gold,[0,20.461,23.39],[0,23.161,7.35],.09)
    })
  }
  emit(ctx,'temple-polishedOnyx',m,[0,shrine,temple])
  b.post(0,shrine,temple,rim,20.156,16)
  copies(ctx,'seven-doors',doors,p=>side(p,true),18)
  copies(ctx,'nine-panels',panels,p=>side(p,false),26)
  copies(ctx,'tripods',fires,brazier,52)
  custom(ctx,'ritual-fire',flames,[0,shrine+23.16,temple])
  tower(ctx)
}
