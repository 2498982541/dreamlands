import {
  BufferAttribute, BufferGeometry, Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicMaterial, Sphere, Vector3,
  type Frustum, type Object3D,
} from 'three'
import type { SiteDef } from '../core/site.ts'
import type { MaterialFactory } from '../render/material.ts'
import { lightGLSL } from '../render/light.ts'
import type { Resources } from '../render/resources.ts'
import { bind, type Fields as Land } from '../terrain/shader.ts'
import regions from '../../content/world/regions.json' with { type:'json' }
import { crops } from './fields.ts'
import { library } from './forest.ts'
import { plots, plotsGLSL } from './plots.ts'
import { layerOf } from './sprays.ts'
import { swardGLSL } from './sward.ts'

// Three nets of tufts round the traveller. Each lies fixed on the land, and the wider
// net shows only where the finer one thins out. Nothing is stored for a tuft.
const nets=[
  {gap:.32,side:8,out:12,wide:.68,tall:.54,cards:2},
  {gap:.56,side:10,out:38,wide:1.0,tall:.54,cards:2},
  {gap:1.25,side:10,out:105,wide:2.1,tall:.54,cards:2},
] as const
const colours=regions.colours.map(row=>new Color(parseInt(row[0],16)))

function patch(side:number,cards:number) {
  const position:number[]=[], index:number[]=[]
  for(let j=0;j<side;j++) for(let i=0;i<side;i++) for(let k=0;k<cards;k++) {
    const n=position.length/3
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) position.push(i+u*.5,j+v*.5,k)
    index.push(n,n+1,n+2,n,n+2,n+3)
  }
  const g=new BufferGeometry().setAttribute('position',new BufferAttribute(new Float32Array(position),3)), n=position.length/3
  g.setAttribute('normal',new BufferAttribute(new Int8Array(n*4),4,true))
  g.setAttribute('uv',new BufferAttribute(new Uint8Array(n*2),2,true))
  return g.setIndex(index)
}

const draw=(layer:number)=>{
  const {gap,side,out,wide,tall}=nets[layer], inner=layer ? nets[layer-1].out : 0
  return `
  uniform vec3 eyeAt,walker,uOrigin;
  uniform highp sampler2D uNoise;
  uniform vec3 meadows[${colours.length}];
  uniform float uTime,thick;
  in vec2 tile;
  out vec3 tuft; // height in the card, light, layer
  out vec3 petals;
  out float gone;
  ${swardGLSL}
  ${plotsGLSL}
  float lane(vec4 b) { return mod(b.z,16.)>=8. && mod(b.z,16.)<15. ? (b.w-128.)/7.9 : 16.; }
  void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
    vec2 ij=floor(p.xy), corner=fract(p.xy)*2.;
    ivec2 at=ivec2(tile*${side}.+ij)+ivec2(${layer*7919});
    int salt=int(p.z);
    vec2 toss=vec2(chance(at.x,at.y,11),chance(at.x,at.y,12));
    float die=chance(at.x,at.y,13), mood=chance(at.x,at.y,14);
    vec2 pos=(tile*${side}.+ij+toss)*${gap.toFixed(2)};
    vec3 far=vec3(pos.x,eyeAt.y,pos.y)-eyeAt;
    float range=length(far.xz);
    p=vec3(0.,-9.e3,0.); n=vec3(0.,1.,0.); t=vec3(1.,0.,0.);
    vColour=vec3(0.); vChart=vec2(0.); tuft=vec3(0.); petals=vec3(0.); gone=0.;
    float stay=1.-smoothstep(${(out*.72).toFixed(1)},${out.toFixed(1)},range+3.*(mood-.5));
    ${layer ? `stay*=smoothstep(${(inner*.55).toFixed(1)},${(inner*.95).toFixed(1)},range);` : ''}
    if(stay<=.02 || die>thick) return;
    if(builtOn(pos)) return;
    // The coarse map holds eight metres a cell. Shake the edges as the ground does.
    vec2 ragged=pos+(toss.yx-.5)*7.;
    vec4 base=groundAt(pos), rough=groundAt(ragged), page=patchAt(pos);
    if(missing(pos,base) || opened(page,base)) return;
    float code=page.z<0. ? rough.z : page.z, kind=mod(code,8.), wet=mod(floor(code/16.),8.)/7.;
    if(page.z>=0. && mod(page.z,16.)==7.) return;
    vec2 q=(pos-edgeMin)/unit-.5; ivec2 k=ivec2(floor(q)); vec2 f=fract(q);
    vec4 la=texel(k),lb=texel(k+ivec2(1,0)),lc=texel(k+ivec2(0,1)),ld=texel(k+1);
    float verge=20.;
    if(max(max(lane(la),lane(lb)),max(lane(lc),lane(ld)))<16.)
      verge=abs(mix(mix(lane(la),lane(lb),f.x),mix(lane(lc),lane(ld),f.x),f.y));
    // Turf comes back in tongues, and a strip of it grows between the ruts.
    float worn=smoothstep(2.35,4.3,verge+1.5*(swardNoise(uNoise,pos/2.7).g-.5));
    float crown=(1.-smoothstep(.12,.42,verge))*smoothstep(.45,.7,swardNoise(uNoise,pos/9.).b)*.5;
    float grows=kind==0. ? 1. : kind==6. ? .55 : kind==1. ? .22 : kind==5. ? .12 : kind==7. ? .5 : 0.;
    grows*=max(worn,crown);
    float west=texture(uAreas,(pos-edgeMin)/extent).a;
    float dark=clamp((128.-255.*west)/127.,0.,1.);
    // In the dark countries what is left stands close together in a few patches, not strewn.
    float clump=smoothstep(.54,.66,.7*swardNoise(uNoise,pos/5.).r+.3*swardNoise(uNoise,pos/19.+4.).g);
    grows=mix(grows,step(.001,grows)*clump*.8,smoothstep(0.,.5,dark));
    if(nightfall(pos)>.02 || die/max(.01,thick)>=min(1.,grows*1.15)) return;
    float y0=heightAt(pos);
    if(y0<.5 || y0>720.) return;
    vec2 slope=vec2(heightAt(pos+vec2(1.,0.))-y0,heightAt(pos+vec2(0.,1.))-y0);
    float steep=length(slope);
    if(steep>1.25) return;
    vec4 plot=page.z<0. ? parcelAt(pos) : vec4(-1.,0.,0.,0.);
    if(steep>.33 || dark>.02) plot.x=-1.;
    vec3 ink=meadows[int(round(texelFetch(uAreas,ivec2((pos-edgeMin)/extent*vec2(textureSize(uAreas,0))),0).b*255.))];
    float high;
    vec3 colour=swardAt(uNoise,pos,ink,wet,plot,high);
    vec4 drift=swardNoise(uNoise,pos/23.), speck=swardNoise(uNoise,pos/5.3+11.);
    float w=${wide.toFixed(2)}*(.8+.45*mood), h=${tall.toFixed(2)}, pick=mood;
    float layerAt=${layerOf('turf')}.;
    bool field=plot.x>=0. && plot.y>1.4;
    petals=mix(vec3(.60,.055,.028),mix(vec3(.88,.86,.78),vec3(.30,.20,.72),step(.62,drift.b)),step(.24,drift.b));
    if(field && plot.x>=${crops.hay} && plot.x<${crops.wheat}) { layerAt=${layerOf('wheat')}.; h=1.02; petals=vec3(.52,.37,.14); colour*=1.1; w*=.85; }
    else if(field && plot.x>=${crops.wheat} && plot.x<${crops.stubble}) { layerAt=${layerOf('stubble')}.; h=.15; w*=.42; }
    else if(field && plot.x>=${crops.stubble} && plot.x<${crops.plough}) return;
    else {
      bool hay=field && plot.x>=${crops.pasture};
      h*=clamp(high+.22,.60,1.45)*(kind==1. || kind==5. ? .6 : 1.);
      h*=1.-.45*smoothstep(.15,.7,steep);
      if(!field && wet>.74 && speck.r>.47 && y0<260.) { layerAt=${layerOf('reeds')}.; h=1.0+.7*mood; w*=.9; colour=mix(colour,vec3(.17,.17,.06),.5); }
      else if(kind==6. && speck.g>.44) { layerAt=pick<.62 ? ${layerOf('fern')}. : ${layerOf('bramble')}.; h=.55+.35*mood; w*=1.2; colour=mix(vec3(.05,.085,.018),vec3(.20,.15,.045),drift.r*drift.r); petals=vec3(.06,.02,.05); }
      else if(steep>.30 && drift.g>.52 && speck.r>.4) { layerAt=${layerOf('heath')}.; h=.42; colour*=.7; petals=vec3(.40,.15,.36); }
      else if(pick<.20+.50*smoothstep(.50,.70,drift.r)+(hay ? .3 : 0.)) { layerAt=${layerOf('seeds')}.; h*=1.55; petals=vec3(.36,.27,.12); }
      else if(pick>.988-.50*smoothstep(.64,.84,drift.a)*smoothstep(.36,.62,speck.r)-(hay ? .07 : 0.) && !(field && plot.x<${crops.pasture} && mood<.97)) {
        layerAt=drift.b<.24 ? ${layerOf('poppy')}. : drift.b<.62 ? ${layerOf('daisy')}. : ${layerOf('bell')}.; h=max(h,.30)*1.3;
      } else if(speck.b>.70 && mood>.4) { layerAt=${layerOf('clover')}.; h=.17; w*=.7; petals=mix(vec3(.75,.6,.62),vec3(.55,.2,.35),speck.a); }
    }
    // Withered to ash grey and dark brown, and low.
    colour=mix(colour,mix(vec3(.36,.23,.13),vec3(.56,.50,.40),smoothstep(.35,.65,drift.a))*(.8+.4*speck.g),dark);
    petals=mix(petals,colour*1.2,dark);
    h*=1.-.45*dark;
    float yaw=6.2831853*chance(at.x,at.y,20+salt)+1.57*float(salt);
    w=min(w,max(.30,h*${['1.45','1.9','3.4'][layer]}))*(1.-.3*dark);
    vec2 along=vec2(cos(yaw),sin(yaw));
    // Beside a wall or a doorstep only narrow tufts find room, and none leans over the sill.
    vec2 arm=along*w*.5, bent=vec2(.92,.39)*.2*h;
    bool tight=builtOn(pos+arm) || builtOn(pos-arm) || builtOn(pos+bent);
    if(tight) {
      w*=.36;
      if(builtOn(pos+arm*.36) || builtOn(pos-arm*.36)) return;
      h*=.8;
    }
    // Whole swathes bow as the wind goes over.
    float blow=uTime*.034-dot(pos,vec2(.11,.047));
    float gust=.5+.5*sin(blow+2.2*drift.r)+.25*sin(uTime*.11+pos.x*.9+pos.y*1.3);
    vec2 bow=(vec2(.92,.39)*(.05+.13*gust)*h+(toss-.5)*.22*h)*(tight ? .3 : 1.);
    vec3 off=vec3(pos.x,y0,pos.y)-walker;
    float foot=(1.-smoothstep(.25,.95,length(off.xz)))*(1.-smoothstep(.6,1.6,abs(off.y)));
    bow+=normalize(off.xz+.001)*foot*h*.9;
    h*=stay*(1.-.62*foot);
    vec3 side=vec3(along.x,dot(slope,along),along.y);
    p=vec3(pos.x,y0-.03,pos.y)+side*(corner.x-.5)*w;
    p.xz+=bow*corner.y*corner.y;
    p.y+=h*corner.y;
    p-=eyeAt;
    n=normalize(vec3(-slope.x,1.,-slope.y)+vec3(along.y,0.,-along.x)*.22*(float(salt)*2.-1.)+vec3(toss.x-.5,0.,toss.y-.5)*.3);
    t=normalize(side);
    vUv=corner;
    tuft=vec3(corner.y,.72+.5*mood,layerAt);
    gone=dark;
    vColour=colour;
    vChart=pos;
  }`
}

const coverage=`
  in vec3 tuft,petals;
  in float gone;
  uniform highp sampler2DArray leaves;
  vec4 drawn;
  bool clipped() {
    // A withered tuft is drawn without its matted foot, which reads as a dark bar.
    drawn=texture(leaves,vec3(vUv.x,mix(vUv.y,.2+.8*vUv.y,step(.01,gone))*.985+.006,floor(tuft.z+.5)));
    return drawn.a<.45;
  }`
const surface=`
  ${lightGLSL}
  uniform mat4 viewMatrix;
  uniform vec3 uHorizon,uDirect,uSun,uAmbient;
  uniform float uHazeDistance;
  vec3 surface() {
    vec3 n=normalize(vNormal), L=mat3(viewMatrix)*uSun, ray=normalize(vView);
    float d=length(vView), up=tuft.x;
    vec3 c=vColour*(.62+1.05*drawn.r)*mix(vec3(.90,.98,.86),vec3(1.16,1.05,.92),drawn.g)*tuft.y;
    float bloom=step(.86,drawn.b), seed=step(.62,drawn.b)*(1.-bloom);
    c=mix(c,petals*(.5+.7*drawn.r),max(bloom,seed*.75));
    // Down between the stalks it is dark, and no brighter far off than the ground is.
    float deep=mix(.55,1.42,smoothstep(0.,.8,up));
    deep=mix(deep,1.12,max(smoothstep(20.,90.,d),.7*gone));
    float shine=sunlit(vView,n), key=max(0.,dot(n,L));
    float behind=pow(max(0.,dot(ray,L)),3.)*up*shine;
    vec3 light=uDirect*2.05*key*shine+uAmbient*vec3(.60,.65,.76)*ambientShare()+uDirect*vec3(.085,.036,.018);
    c=c*light*deep+c*vec3(1.35,1.2,.42)*uDirect*(1.3*behind+.22*shine*up*(1.-key));
    c=mix(c,vec3(dot(c,vec3(.24,.67,.09)))*.78,.5*gone);
    return mix(mix(uHorizon,uHorizon*.06,gone),c,exp(-d/uHazeDistance));
  }`

export async function turf(gpu:Resources,site:SiteDef,parent:Object3D,land:Land,height:(x:number,z:number)=>number) {
  const [lib,laid]=await Promise.all([library(gpu),plots(gpu)]), eye=new Vector3(), walker=new Vector3(), lifetime=new AbortController()
  const thick={value:1}, sphere=new Sphere()
  const layers=nets.map((net,i)=>{
    const {gap,side,out,cards}=net, span=gap*side, half=Math.ceil(out/span)+1, slots:[number,number,number][]=[]
    for(let z=-half;z<=half;z++) for(let x=-half;x<=half;x++) {
      const near=Math.hypot(Math.max(0,Math.abs(x)-1),Math.max(0,Math.abs(z)-1))*span, beyond=(Math.hypot(x,z)+1.5)*span
      if(near<out && beyond>(i?nets[i-1].out*.55:0)) slots.push([x,z,Math.hypot(x,z)])
    }
    slots.sort((a,b)=>a[2]-b[2])
    const geometry=new InstancedBufferGeometry(), source=patch(side,cards)
    geometry.setIndex(source.index)
    for(const [key,a] of Object.entries(source.attributes)) geometry.setAttribute(key,a)
    const tiles=new InstancedBufferAttribute(new Float32Array(slots.length*2),2)
    geometry.setAttribute('tile',tiles)
    geometry.instanceCount=0
    const mesh=new Mesh(geometry,new MeshBasicMaterial())
    mesh.name='cover-turf-'+i
    mesh.renderOrder=[-4,-2,1][i]
    mesh.frustumCulled=false
    const factory:MaterialFactory=ctx=>{
      const shared=bind(land,ctx)
      Object.assign(ctx.uniforms,{leaves:lib.uniforms.leaves,eyeAt:{value:eye},walker:{value:walker},...laid.uniforms,
        meadows:{value:colours},thick})
      return {side:DoubleSide,vertex:shared+draw(i),discard:coverage,surface}
    }
    let ready=false, pending=false, stale=true
    const upload=gpu.mesh(mesh,{site,factory,signal:lifetime.signal}).then(m=>{ m.caster.visible=false; ready=true })
    parent.add(mesh)
    function update(frustum:Frustum) {
      if(!stale) return
      if(!ready || pending) return
      stale=false
      const x=Math.floor(eye.x/span), z=Math.floor(eye.z/span), to=tiles.array as Float32Array
      let n=0
      for(const [a,b] of slots) {
        const px=(x+a+.5)*span-eye.x, pz=(z+b+.5)*span-eye.z
        const y=height(eye.x+px,eye.z+pz)-eye.y
        sphere.center.set(px,Number.isFinite(y)?y:0,pz)
        sphere.radius=span*.75+2+.10*Math.hypot(px,pz)
        if(!frustum.intersectsSphere(sphere)) continue
        to[2*n]=x+a
        to[2*n+1]=z+b
        n++
      }
      if(!n) { mesh.visible=false; return }
      pending=true
      void gpu.queue.schedule(n*8,()=>{
        tiles.addUpdateRange(0,2*n)
        tiles.needsUpdate=true
        geometry.instanceCount=n
        mesh.visible=true
        pending=false
      },lifetime.signal,true) // ahead of a town that streams in, or the walker leaves the grass behind
    }
    return {mesh,update,upload,turn() { stale=true }}
  })
  await Promise.all(layers.map(l=>l.upload))
  return {
    show(visible:boolean) { for(const l of layers) l.mesh.visible=visible },
    move(at:Vector3,feet:Vector3) {
      eye.copy(at)
      walker.copy(feet)
      thick.value=gpu.quality.density
    },
    // A net whose last view is still on its way takes the new one afterwards.
    update(frustum:Frustum,turned:boolean) {
      if(!turned) { for(const l of layers) l.update(frustum); return }
      for(const l of layers) l.turn()
      laid.move(eye.x,eye.z)
      for(const l of layers) l.update(frustum)
    },
    dispose() {
      lifetime.abort()
      for(const {mesh} of layers) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose() }
    },
  }
}
