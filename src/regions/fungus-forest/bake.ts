import type { Matrix4 } from 'three'
import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { at, Body, pose, Relief, skyline, solid, tau } from '../pnath/relief.ts'

export {inputs} from '../pnath/relief.ts'
const {cos,sin}=Math

// The gills fan out from a bent stalk and fold back over the wet rim.
function mushroom(form:number) {
  const stalk=new Relief(),cap=new Relief(),gills=new Relief()
  const bend=(v:number)=>1.2*sin(form+v*3)*v
  const stem=[[0,2.42],[.05,1.75],[.11,1.36],[.27,1.0],[.45,.82],[.60,.72],[.67,.70],[.685,1.16],[.70,1.20],[.715,.72],[.86,.83],[1,1.48]]
  stalk.grid(34,11,(u,_v,_i,j)=>{
    const a=u*tau,[v,w]=stem[j],r=w*(1+.19*sin(7*a+form+v))
    return [bend(v)+sin(a)*r,v*12-1,r*cos(a)]
  },.74)
  const rim=(a:number)=>1.26*sin(3*a+form)+.51*cos(7*a)+.13*sin(19*a+form)
  const leaf=(a:number,r:number,y:number)=>{
    const w=r*(1+.07*sin(4*a+form)+.04*cos(9*a))
    return [w*sin(a)+bend(1),11+y+rim(a)*r*.123,w*cos(a)*.89] as const
  }
  gills.grid(96,9,(u,v,i)=>{
    const w=(i%2?.11:-.105)*sin(v*Math.PI)
    return leaf(u*tau,.85+7.12*v,2.41*v-1.42*sin(v*2.87)+w-.35)
  },.91,1)
  const profile:[number,number][]=[[7.90,1.62],[8.08,1.55],[8.27,1.63],[8.36,1.83],[8.29,2.06],[8.05,2.27],[7.4,2.52],[6.3,2.83],[4.9,3.28],[3.3,3.80],[1.8,4.20],[.7,4.38],[.05,4.42]]
  cap.grid(72,12,(u,_v,_i,j)=>{
    const [r,y]=profile[j],a=u*tau
    return leaf(a,r*(1+(j<5?.012*sin(31*a+form):0)),y+(j>5&&j<11?.16*sin(a*5+form+j)*sin(j*2.3+form):0))
  },.8)
  // Torn scraps of the veil lie on the cap as warts.
  for(let k=0;k<30;k++){
    const a=k*2.4+form,r=1.2+6.1*Math.sqrt(k/30),i=profile.findIndex(([q])=>q<r && q<8),[q0,y0]=profile[i-1],[q1,y1]=profile[i]
    const [x,y,z]=leaf(a,r,y0+(y1-y0)*(r-q0)/(q1-q0))
    cap.bulb(x,y+.02,z,.24+.10*sin(k*7),.13,.22+.09*sin(k*5),7,1)
  }
  return {stalk,cap,gills}
}

export const bake:Bake=async ctx=>{
  const rng=random('the underside of the night')
  const floor=new Body(),sil=new Relief(),groups:Matrix4[][]=[[],[],[]],young:Matrix4[]=[]
  for(let i=-7;i<=7;i++) for(let j=-7;j<=7;j++){
    if(!i || !j || rng()<.21) continue
    const x=i*18+(rng()-.5)*11,z=j*18+(rng()-.5)*11
    const a=rng()*tau,t=.59+rng()*1.08,h=t*(.74+rng()*.68)
    groups[Math.floor(3*rng())].push(pose(x,0,z,a,t,h,t))
    solid(floor,x,-1,z,2*t,11*h,2*t)
    if(Math.hypot(x,z)<55) sil.turn([[-1,2],[11*h,1],[13*h,7*t],[15*h,.22]],7,.73,at(x,0,z))
    for(let k=0;k<5;k++){
      const d=1.73+2.53*rng(),w=a+k*2.41
      young.push(pose(x+d*sin(w),-.03,z+d*cos(w),w,.4+rng()*1.13))
    }
  }
  for(let i=-6;i<=6;i++){
    if(!i) continue
    for(const side of [-1,1]){
      const x=side*(5.6+rng()*4),z=i*14+4*rng(),t=.51+rng()*.65
      groups[Math.floor(rng()*3)].push(pose(x,0,z,rng()*tau,t,t*.86,t))
      solid(floor,x,-.32,z,2*t,8*t,2*t)
      for(let k=0;k<6;k++)
        young.push(pose(x+1.6*sin(k),0,z+2*cos(k),k,.5+1.24*rng()))
    }
  }
  const peat=new Relief()
  peat.grid(96,96,(u,v)=>[(u-.5)*271,.054+.041*sin(u*104)*sin(v*98),(.5-v)*271],.28)
  peat.emit(ctx,'ground-peat')
  for(const [i,list] of groups.entries()){
    const {stalk,cap,gills}=mushroom(i*1.8)
    stalk.instances(ctx,'stipe-'+i,list,1,65)
    cap.instances(ctx,i?'cap-'+i:'milk-caps',list,1,65)
    gills.instances(ctx,'gills-'+i,list,1,65)
  }
  const small=new Relief()
  for(let k=0;k<5;k++){
    const t=k?1/(1+k*.51):1,f=at(.19*k*sin(k*4),0,.17*k*cos(k*4))
    small.turn([[-.28,.126],[.2*t,.07],[.41*t,.059],[.52*t,.07],[.60*t,.20*t],[.57*t,.36*t],[.60*t,.43*t],[.68*t,.44*t],[.80*t,.375*t],[.92*t,.24*t],[.99*t,.09*t],[1*t,.01]],14,.9,f)
  }
  small.instances(ctx,'fruiting-bodies',young,1,41)
  ctx.collider('stems',floor.geometry())
  skyline(ctx,sil)
}
