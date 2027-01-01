import { patches } from './lay.ts'
import { ascend } from './climb.ts'
import { Group, MathUtils, Mesh, Vector3 } from 'three'
import type { Attach } from '../../core/site.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import type { MaterialFactory } from '../../render/material.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { carved } from './carved.ts'
import { light, pale, spectral, type Puff } from './flames.ts'
import { marker } from './distance.ts'
import { foot, vale } from './plan.ts'
import { drone } from '../../audio/scene.ts'

const smooth=MathUtils.smoothstep
export const attach:Attach=async rt=>{
  const {site,root,events,gpu}=rt
  const params=new URLSearchParams(location.search),view=site.views[Number(params.get('view'))]
  const preview=params.has('shot')
  const feet=new Vector3(),eye=new Vector3(),origin=new Vector3(...vale)
  const wave={value:-1}
  // Reconstruct the same banks under each scattered tile. The travelling
  // bulge lifts the fine bones and the continuous bed together.
  const moving:MaterialFactory=ctx=>{
    ctx.uniforms.wave=wave
    ctx.uniforms.feet={value:feet}
    return {...carved(ctx),
      vertex:`uniform float wave;
        uniform vec3 feet,uWorldEye;
        void deform(inout vec3 p,inout vec3 n,inout vec3 t){
          vec3 q=(modelMatrix*vec4(p,1.)).xyz+uWorldEye-vec3(${vale.join(',')});
          float x=q.x,z=q.z;
          float ridge=1.4+.66*sin(.13*z+x*.23)+.51*cos(.36*x-.16*z);
          float bank=smoothstep(1.5,13.5,abs(x+1.2*sin(z*.26)));
          float y=bank*(ridge+2.6*(1.-smoothstep(4.,20.,abs(x-15.))))+.24*smoothstep(0.,5.,abs(x))*sin(z*.36);
          float d=length(q.xz-feet.xz);
          float front=length(q.xz-vec2(-5.,-44.))-wave;
          float crest=exp(-.19*front*front)*smoothstep(0.,8.,wave)*(1.-smoothstep(45.,57.,wave));
          p.y+=y*clamp((abs(x-30.)-2.)*.22,0.,1.)+crest*(.11+4.6*smoothstep(.88,19.,d));
vColour*=.62+.38*exp(-.004*d*d)+.35*crest;
        }`}
  }
  const [bed,near,mid,bank]=await Promise.all(['bone-floor','ivory','weathered-bones','giant-bones'].map(name=>rt.use(name,moving)))
  for(const group of [bed,near,mid,bank]) group.traverse(m=>{
    if(m instanceof Mesh) m.geometry.boundingSphere!.radius+=6
  })
  const sea=new Group()
  sea.add(bed,bank)
  const tiles=patches.map(([x,z,a])=>{
    const g=new Group()
    g.position.set(x,0,z)
    g.rotation.y=a
    g.add(mid.clone(),near.clone())
    sea.add(g)
    return g
  })
  const release=ascend(rt)
  // Death-fire has run down to the foot of the crag, most of it beside the rope.
  const crusts:[number,number,number,number][]=[[-3.4,2.6,foot-15,1.3],[4.2,5.4,foot-15.5,1.7],[-19,9,foot-17,2.4],[20,3.5,foot-16,1.8],[38,13,foot-15,2.6],[-41,5,foot-16,2.2],[-2,24,foot-15,2.2]]
  const flames=await light(rt,{
    flame:crusts.flatMap(([x,y,z,h],i)=>[0,1,2,3].map((k):Puff=>({at:[x+(k-1.5)*h*.6,y+.35*h*Math.sin(k*2+i),z+.3*(k%2)],w:h*.75,h:h*(1.2-.2*k),ink:pale}))),
    halo:crusts.map(([x,y,z,h]):Puff=>({at:[x,y+h*.4,z+.8],w:h*8,h:h*8,ink:[.26,.52,.80]})),
    spore:Array.from({length:70},(_,i):Puff=>({at:[34*Math.sin(i*2.4)*Math.sqrt(i/70),.6,-14+34*Math.cos(i*2.4)*Math.sqrt(i/70)],w:.022,h:5+i%4,ink:spectral})),
  })
  const lamps=kindle(gpu,site,crusts.map(([x,y,z,h])=>({at:[x,y+.5*h,z+3.2],ink:0x9cc6f4,power:1.5+.5*h,reach:20+9*h,flicker:.5})))
  // Nobody sees further down here than a ring of light round the own feet.
  const ring=kindle(gpu,site,[{at:[0,3,0],ink:0xe4dccb,power:2.0,reach:19}])
  root.add(sea)
  const remove=marker(rt,'night-gaunts-exit','ladder-entry')
  const rungs=root.getObjectByName('rungs-ash')!,hemp=root.getObjectByName('rope-hemp')!
  const bone=root.getObjectByName('falling-skull')!
  const rustle=drone('bone-rustle',rt.events)
  const signal=(name:string)=>events.emit('event',{site:site.id,name})
  let time=0,begun=-1,heard=false,touched=false
  const off=events.on('tick',({seconds})=>{
    const app=window.dreamlands,sim=app?.game?.sim
    if(sim && sim.frame!=='underworld'){rustle.set(0);return}
    if(app) eye.copy(app.eye).sub(origin)
    else eye.set(...view.eye)
    if(sim) feet.copy(sim.position).sub(origin)
    else feet.copy(eye).setY(0)
    time+=seconds
    ring.hearths[0].at=[vale[0]+feet.x+1.1,vale[1]+feet.y+3.1,vale[2]+feet.z-1.4]
    const d=Math.hypot(feet.x,feet.z-foot)
    if(begun<0 && feet.length()<42 && !sim?.journey){
      begun=time
      signal('heave')
    }
    if(begun>=0) wave.value=4.2*(time-begun-.65)
    if(preview) wave.value=26
    const gap=Math.hypot(feet.x+5,feet.z+44)-wave.value
    if(wave.value>0 && gap<25 && !heard){heard=true;signal('rustle')}
    if(wave.value>0 && gap<1.4 && !touched){touched=true;signal('touch')}
    const motion=smooth(wave.value,0,7)*(1-smooth(wave.value,45,54))
    rustle.set((.083+.39*Math.exp(-.043*Math.abs(gap)))*motion*(1-smooth(feet.length(),62,79)))
    const lift=Math.max(0,34-13.5*(time%4)**2)
    bone.position.set(-1.7+.25*Math.sin(time),.22+lift,foot+1.8)
    bone.rotation.x=lift*.47
    rungs.position.x=hemp.position.x=
      .115*Math.sin(4.9*time)*Math.exp(-Math.abs(feet.y-4)*.41)*(1-smooth(d,1,7))
    sea.visible=eye.y<107 && eye.length()<151
    ring.level=lamps.level=eye.y<900 && eye.length()<1000 ? 1 : 0
    flames.visible=lamps.level>0
    if(sea.visible) for(const g of tiles){
      const r=Math.hypot(eye.x-g.position.x,eye.z-g.position.z)
      g.visible=r<31
      g.children[0].visible=r>=9
      g.children[1].visible=r<9
    }
  })
  const stop=beforePlants(gpu,({frame,uniforms:u,scene})=>{
    const game=window.dreamlands?.game
    if(frame!=='underworld'||!game) return
    const j=game.sim.journey
    const carried=j?.route.id==='night-gaunts'
    if(!carried && (j || eye.length()>95)) return
    if(carried) {
      // The needles of Thok reach down to the bones themselves.
      const spur=scene.getObjectByName('thok-and-bones')!
      spur.visible=false
      scene.getObjectByName('firmament')!.visible=false
    }
    const y=eye.y+vale[1]
    u.uHorizon.value.setHex(0)
    u.uHazeDistance.value=49+1850*smooth(y,-2300,-500)*(1-smooth(y,3270,3940))
    if(carried || eye.length()<36){
      game.terrain.root.getObjectByName('underworld')!.visible=false
      for(const e of game.stream.entries) if(e.site.id!==site.id && e.site.id!=='thok') e.stream.root.visible=false
    }
  })
  return ()=>{ring.put();lamps.put();flames.put();off();remove();release();stop();sea.removeFromParent();rustle.dispose()}
}
