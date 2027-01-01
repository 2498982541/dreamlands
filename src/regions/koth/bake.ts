import { flight, rubble } from './flight.ts'
import { braziers } from './fires.ts'
import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { at, Body, embers, inputs as common, pose, Relief, skyline, solid, tau } from '../pnath/relief.ts'
import { collision, drum, entrance, upper } from '../gug-city/masonry.ts'

export const inputs=[...common,'src/regions/gug-city/{masonry,avenue}.ts','src/routes/koth/route.ts','src/routes/path.ts','src/regions/koth/{flight,fires}.ts']
const {sin,cos}=Math
const r=29
const z0=17-r

function sign() {
  const relief=new Relief()
  // A trefoil lifted clear of its own crossings, with the three ends turning in.
  const knots=Array.from({length:193},(_,i)=>{
    const a=i*tau/192
    const x=(sin(a)+2*sin(2*a))*1.64,y=(cos(a)-2*cos(2*a))*1.57
    return [x,18.6+y,z0+Math.sqrt(r*r-x*x)+.69-.57*sin(3*a)] as const
  })
  relief.tube(knots,.495,14,.96)
  for(let i=0;i<3;i++){
    const phi=i*tau/3
    const hook=Array.from({length:27},(_,j)=>{
      const t=j/26,a=phi+.28*cos(t*5.86),w=4.47+1.27*sin(t*5.86)
      const x=w*sin(a)
      return [x,18.6-w*cos(a),z0+Math.sqrt(r*r-x*x)+.48+.22*cos(t*5.86)] as const
    })
    relief.tube(hook,hook.map((_,k)=>.43-k*.013),10,.82)
  }
  return relief
}

export const bake:Bake=async ctx=>{
  const wall=new Relief(),top=new Relief(),body=new Body(),sil=new Relief()
  entrance(wall,r,true)
  drum(wall,r,24,1)
  ctx.mesh({name:'tower-basalt',position:[0,0,0],geometry:wall.geometry().translate(0,0,z0),ink:0,tone:1})
  collision(body,0,z0,r,0,true)
  upper(top,r,880)
  top.instances(ctx,'unending-storeys',[pose(0,44,z0)],8)
  sign().emit(ctx,'sign-of-koth')
  const steps=new Relief(),gravel=new Relief()
  const rnd=random('the step of a fugitive')
  const places=[]
  for(let j=0;j<38;j++){
    const z=8-j*1.2,y=.9*j+.05
    const chip=.47*rnd()
    steps.block(-6.19-chip,y-.27,z-.61,8.7-2*chip,1.17,1.22,.148,.58)
    steps.block(-6.19-chip,y+.64,z-.056,8.75-2*chip,.235,.39,.081,.86)
    solid(body,-6.19-chip,y-.26,z-.6,8.69-2*chip,1.16,1.2)
    const floor=(u:number,v:number)=>[u,y+.9*v,z-1.2*v] as const
    body.quad(floor(-1.85,0),floor(5.46,0),floor(5.46,1),floor(-1.85,1))
    for(let i=0;i<7;i++){
      const x=i%2?-1.99+rnd()*.61:3.99+1.67*rnd()
      const v=rnd()
      places.push(pose(...floor(x,v),rnd()*tau,.22+.42*rnd(),.17+.6*rnd(),.29+.56*rnd()))
    }
  }
  gravel.grid(18,114,(u,v)=>{
    const x=-1.86+u*7.33
    const t=Math.max(0,Math.min(1,Math.abs(x)-1))
    return [x,.05+v*34.2+t*.135*sin(76*v+4*x)*sin(70*v-2*x),8-v*45.6]
  },.81)
  for(const side of [-1,1]){
    const x=side<0?-10.54:5.47
    gravel.grid(43,2,(u,v)=>{
      const t=side<0?1-u:u
      return [x,-1+v*(1.03+34.2*t),8-t*45.6]
    },.4)
  }
  rubble(ctx,'broken-stone-',places)
  embers(ctx,braziers)
  steps.emit(ctx,'giant-stair')
  gravel.emit(ctx,'rubble-ramp')
  const inner=new Relief()
  for(const side of [-1,1]){
    const x=side<0?-10.57:5.53
    solid(body,x,-1,-12.5,.48,54,47)
    inner.grid(16,8,(u,v)=>{
      const t=side<0?u:1-u
      return [x,-.8+v*54,11-47*t]
    },.33)
    for(let i=0;i<5;i++) inner.block(x,-.5,6-i*9,1.12,50,1.61,.24,.55)
  }
  inner.grid(22,32,(u,v)=>{
    const a=Math.PI*u
    return [-2.52+8.2*cos(a),9.9+v*35.25+6.8*sin(a),11-v*47]
  },.19)
  for(let j=0;j<5;j++){
    const z=6-j*9
    inner.tube(Array.from({length:24},(_,k)=>{
      const a=Math.PI*k/23
      return [-2.52+7.97*cos(a),9.88+.75*(11-z)+6.66*sin(a),z] as const
    }),.54,10,.42)
  }
  inner.emit(ctx,'shaft-basalt')
  flight(ctx)
  ctx.collider('tower',body.geometry())
  sil.turn([[-1,r],[118,r-.76]],28,.72,at(0,0,z0))
  skyline(ctx,sil)
}
