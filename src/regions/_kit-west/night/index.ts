import {
  Color, CustomBlending, CylinderGeometry, DstColorFactor, GreaterDepth, Group, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, BackSide, FrontSide,
  DoubleSide, Matrix4, Mesh, MeshBasicMaterial, OneFactor, PlaneGeometry, ZeroFactor, type BufferGeometry, type Material,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Vec3 } from '../../../core/frames.ts'
import type { SiteRuntime } from '../../../core/site.ts'
import { hearthTime } from '../../../render/extensions/fires.ts'
import type { MaterialFactory } from '../../../render/material.ts'
import { light, type Puff } from '../../pnath/flames.ts'

// The night of a town: panes that come on one by one after sunset, lamps and fires, the pool
// each paints on whatever lies near it, and its glitter on the water. By day nothing of it is drawn.
export type Ink=readonly [number,number,number]
export const gold:Ink=[1.75,.80,.21], ember:Ink=[1.9,.60,.12], pale:Ink=[1.5,1.12,.62]

// The matrix sets a square of one metre. late runs from 0, lit from sunset until dawn, to 1, lit last and out
// before midnight. bars are the lights across and up, a round hole has none,
// and what is veiled stands behind water and has no edge.
export interface Pane { m:Matrix4; ink?:Ink; late?:number; bars?:readonly [number,number]|'round'|'veiled' }
export interface Lamp {
  at:Vec3 // the middle of a lantern, the foot of a flame
  as?:'lantern'|'fire'|'glow' // a glow has no body of its own
  ink?:Ink
  power?:number
  reach?:number
  late?:number
  size?:number
  foot?:number // the ground its post or tripod stands on
  hung?:number // the height its chain hangs from
  water?:number // the level of the water that carries its glitter
  banks?:number // half the width of a canal along z, where that water ends
  walls?:number // half the width of the room it burns in, at the back wall and open towards +z
}

const evening=`
  uniform vec3 uSolar;
  float evening(float r) {
    return uSolar.x<0. ? smoothstep(.0,.012,mix(.085,-.24,r)-uSolar.y) : step(r*r*1.3,.16)*smoothstep(.02,-.05,uSolar.y);
  }`
const still='bool clipped(){return false;}'

const glass:MaterialFactory=()=>({
  side:FrontSide,colourOnly:true,
  vertex:`${evening}
    in vec3 instanceColor;
    in vec4 lot;
    out vec3 ink;
    out vec4 way;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
      float on=evening(lot.x);
      ink=instanceColor*on;
      way=vec4(lot.yzw,length(instanceMatrix[0].xyz)/length(instanceMatrix[1].xyz));
      if(on==0.) p=vec3(0.);
    }`,
  discard:'in vec4 way; bool clipped(){return way.y<0. && way.y>-1.5 && length(vUv-.5)>.5;}',
  surface:`
    in vec3 ink;
    uniform float uHazeDistance;
    uniform vec3 uHorizon;
    vec3 surface() {
      float s=way.x, other=fract(s*17.3);
      // One lamp stands somewhere in the room. The corners stay brown.
      vec2 q=vUv-vec2(.25+.5*s,.30+.25*other);
      q.x*=way.w;
      float d=dot(q,q);
      vec3 c=ink*(.26+1.15*exp(-2.6*d))*mix(vec3(1.,.72,.45),vec3(1.12,1.16,1.3),exp(-4.*d));
      if(way.y>0.) {
        vec2 g=vUv*way.yz, e=.5-abs(fract(g)-.5), size=vec2(way.w,1.)/way.yz, px=fwidth(g);
        vec2 lead=smoothstep(vec2(.030)/size+px,vec2(.016)/size,e)*step(.5,g)*step(g,way.yz-.5);
        c*=1.-.93*max(lead.x,lead.y);
        // Half drawn cloth.
        if(other>.55) c*=mix(1.,.34,smoothstep(.012,-.012,(s>.5?vUv.x:1.-vUv.x)-.34-.02*sin(vUv.y*21.+s*40.)));
      }
      if(way.y<-1.5) { vec2 e=vUv*2.-1.; c=ink*exp(-3.*dot(e,e))*smoothstep(1.,.3,length(e)); }
      return mix(uHorizon,c,exp(-length(vView)/uHazeDistance));
    }`,
})

const horn:MaterialFactory=ctx=>{
  ctx.uniforms.hearth=hearthTime
  return {side:FrontSide,discard:still,
    vertex:`${evening}
      uniform float hearth;
      in vec3 instanceColor;
      in vec4 lot;
      out vec3 ink;
      void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
        float on=evening(lot.x);
        ink=instanceColor*on*(1.+.05*sin(hearth*3.1+lot.y*40.));
        if(on==0.) p=vec3(0.);
      }`,
    surface:`in vec3 ink;
      vec3 surface(){
        // Brightest where one looks straight through to the wick, deep in colour at the rim.
        float k=abs(dot(normalize(vNormal),normalize(vView)));
        return ink*(.30+.75*k*k)+dot(ink,vec3(.3))*vec3(.8,.62,.38)*smoothstep(.72,1.,k)*exp(-14.*(vUv.y-.42)*(vUv.y-.42));
      }`,
  }
}

// What a lamp does to the things round it. The picture already holds them in the poor light of the
// night: it is multiplied here by what the lamp would give more, so every stone keeps its colour.
const spill:MaterialFactory=ctx=>{
  ctx.uniforms.hearth=hearthTime
  return {side:BackSide,discard:still,alpha:'0.',
    vertex:`${evening}
      uniform float hearth;
      in vec3 instanceColor;
      in vec4 lot;
      flat out vec3 ink, lamp;
      flat out float reach, walls;
      flat out mat3 house;
      void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
        float on=evening(lot.x), a=hearth, s=lot.y*60.;
        ink=instanceColor*on*(1.+lot.z*(.13*sin(a*7.3+s)+.09*sin(a*12.7+s*3.)+.10*sin(a*2.1+s)));
        lamp=(modelViewMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;
        reach=length(instanceMatrix[0].xyz)*.5;
        walls=lot.w;
        house=mat3(modelViewMatrix);
        if(on==0.) p=vec3(0.);
      }`,
    surface:`
      flat in vec3 ink, lamp;
      flat in float reach, walls;
      flat in mat3 house;
      uniform highp sampler2D uSeen;
      uniform mat4 viewMatrix;
      uniform vec3 uAmbient,uDirect,uSun;
      uniform float uShadowFloor;
      float far(ivec2 i) { return texelFetch(uSeen,i,0).r; }
      vec3 surface() {
        ivec2 i=ivec2(gl_FragCoord.xy);
        vec3 ray=vView/-vView.z, rx=dFdx(ray), ry=dFdy(ray);
        float s=far(i);
        if(s<=0. || (floatBitsToUint(s)&1u)==1u) return vec3(0.);
        vec3 p=ray*s, way=lamp-p;
        float d=length(way), r=d/reach;
        if(r>=1.) return vec3(0.);
        vec3 q=-way*house;
        if(walls>0. && (abs(q.x)>walls || q.z<-1.2)) return vec3(0.);
        // The face is read from the neighbour that lies on it, not from the one behind its edge.
        float a=far(i+ivec2(1,0)), b=far(i-ivec2(1,0)), e=far(i+ivec2(0,1)), f=far(i-ivec2(0,1));
        vec3 u=abs(a-s)<abs(b-s) ? (ray+rx)*a-p : p-(ray-rx)*b;
        vec3 v=abs(e-s)<abs(f-s) ? (ray+ry)*e-p : p-(ray-ry)*f;
        vec3 n=normalize(cross(u,v));
        float side=dot(n,way)/max(d,.01), fall=(1.-r*r)*(1.-r*r)/(1.+18.*r*r);
        vec3 give=ink*fall*(.10*smoothstep(-.35,.2,side)+.90*max(0.,side));
        vec3 has=uAmbient*mix(vec3(.25,.17,.24),vec3(.60,.65,.84),.5+.5*dot(n,viewMatrix[1].xyz))*.8+uShadowFloor*.4
          +uDirect*1.5*max(0.,dot(n,mat3(viewMatrix)*uSun));
        // Close to a flame the stone would burn out to yellow. The hue is kept and the brightness bends.
        give/=1.+.42*max(give.r,give.g);
        return give/has;
      }`,
  }
}

// Ripples turn the lamp towards the eye wherever their slope fits.
const glitter:MaterialFactory=ctx=>{
  ctx.uniforms.hearth=hearthTime
  return {side:DoubleSide,discard:still,alpha:'1.',
    vertex:`${evening}
      in vec3 instanceColor;
      in vec4 lot;
      flat out vec3 ink, eye;
      out vec3 spot;
      flat out vec2 lampAt;
      flat out float banks;
      void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
        float on=evening(lot.x);
        ink=instanceColor*on;
        vec3 l=instanceMatrix[3].xyz;
        lampAt=l.xz;
        banks=lot.z;
        eye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz-l;
        float run=length(eye.xz);
        vec2 to=eye.xz/max(run,.01);
        float half_=1.+.05*min(run,90.);
        vec2 q=to*(uv.y*(min(run,110.)+3.)-3.)+vec2(-to.y,to.x)*(uv.x*2.-1.)*half_;
        p=on==0. || eye.y<-lot.w ? vec3(0.) : vec3(q.x,-lot.w,q.y);
        spot=p;
      }`,
    surface:`
      flat in vec3 ink, eye;
      flat in vec2 lampAt;
      flat in float banks;
      in vec3 spot;
      uniform highp sampler2D uNoise;
      uniform float hearth;
      vec2 soft(vec2 p) { vec2 i=floor(p),f=p-i; return textureLod(uNoise,(i+f*f*(3.-2.*f)+.5)/128.,0.).rg-.5; }
      vec3 surface() {
        vec3 e=normalize(eye-spot), h=normalize(e+normalize(-spot));
        vec2 at=spot.xz+lampAt, tilt=h.xz/h.y;
        // Ripples are hardly ever as steep as this, and most of the strip ends here.
        float steep=dot(tilt,tilt), ends=1.-smoothstep(.02,.075,steep);
        if(banks>0.) ends*=1.-smoothstep(banks-.9,banks,abs(at.x));
        if(ends==0.) return vec3(0.);
        vec2 slope=.36*soft(at*vec2(1.3,1.6)+vec2(.5,.3)*hearth)+.36*soft(at*vec2(4.3,3.7)-vec2(.6,.9)*hearth)+.24*soft(at*11.3+vec2(1.1,-.7)*hearth);
        vec2 off=tilt-slope;
        float near=length(eye-spot), glint=exp(-dot(off,off)/(.0045+.00003*near));
        float f=.06+.94*pow(1.-max(0.,dot(e,h)),5.);
        vec3 c=ink*glint*f*ends*(1.-smoothstep(.7,1.,abs(vUv.x*2.-1.)))*exp(-dot(spot,spot)/9000.);
        return c/(1.+.9*max(c.r,c.g));
      }`,
  }
}

function iron(lamps:readonly Lamp[]) {
  const parts:BufferGeometry[]=[]
  const post=(x:number,y:number,z:number,h:number,r:number,top=r)=>parts.push(new CylinderGeometry(top,r,h,6).translate(x,y+h/2,z))
  for(const {at:[x,y,z],as='lantern',size=1,foot,hung} of lamps) {
    if(as==='lantern') {
      const h=.27*size, w=.17*size
      parts.push(new CylinderGeometry(.03*size,w*1.35,.13*size,6).translate(x,y+h+.05*size,z))
      parts.push(new CylinderGeometry(w*1.2,w*.9,.06*size,6).translate(x,y-h-.02*size,z))
      if(hung!==undefined) post(x,y+h,z,hung-y-h,.022*size)
      if(foot!==undefined) post(x,foot-.2,z,y-h-foot+.2,.075,.05)
    } else if(as==='fire' && foot!==undefined) {
      // A basket on three legs, set out by the watch at dusk.
      parts.push(new CylinderGeometry(.42*size,.20*size,.34*size,9).translate(x,y-.10*size,z))
      for(let i=0;i<3;i++) {
        const a=i*2.094+x, h=y-foot
        parts.push(new CylinderGeometry(.035,.035,h*1.12,5).rotateX(-.30).translate(0,h/2-.1,.16*h).rotateY(a).translate(x,foot,z))
      }
    }
  }
  return parts.length ? mergeGeometries(parts) : undefined
}

export interface Night { panes?:readonly Pane[]; lamps?:readonly Lamp[] }

// The town does not wait for it: its programs are linked while one is still on the way.
export function night(rt:SiteRuntime,what:Night) {
  let put:(()=>void)|undefined, gone=false
  void dusk(rt,what).then(end=>{ if(gone) end(); else put=end })
  return ()=>{ gone=true; put?.() }
}

async function dusk(rt:SiteRuntime,{panes=[],lamps=[]}:Night) {
  const {gpu,site}=rt, root=new Group(), own:Mesh[]=[]
  root.name='night'
  root.visible=false
  const seed=(i:number)=>(i*.61803+.17)%1
  async function copies(name:string,geometry:BufferGeometry,factory:MaterialFactory,count:number,
    set:(i:number)=>{m:Matrix4;ink:Ink;gain:number;lot:readonly [number,number,number,number]},order=0) {
    if(!count) return
    const mesh=new InstancedMesh(geometry,new MeshBasicMaterial() as Material,count), lots=new Float32Array(4*count)
    mesh.name='night-'+name
    for(let i=0;i<count;i++) {
      const {m,ink:[r,g,b],gain,lot}=set(i)
      mesh.setMatrixAt(i,m)
      mesh.setColorAt(i,new Color(r*gain,g*gain,b*gain))
      lots.set(lot,4*i)
    }
    geometry.setAttribute('lot',new InstancedBufferAttribute(lots,4))
    mesh.renderOrder=order
    await gpu.mesh(mesh,{site,factory})
    root.add(mesh)
    own.push(mesh)
    return mesh
  }
  const lanterns=lamps.filter(l=>(l.as ?? 'lantern')==='lantern'), wet=lamps.filter(l=>l.water!==undefined), fires=lamps.filter(l=>l.as==='fire')
  const stands=iron(lamps)
  const lift=(l:Lamp)=>l.as==='fire' ? .55*(l.size ?? 1) : 0
  const [,,pools,streaks,flames]=await Promise.all([
    copies('panes',new PlaneGeometry(1,1),glass,panes.length,i=>{
      const {m,ink=gold,late=0,bars=[2,2]}=panes[i]
      return {m,ink,gain:.95+.45*seed(3*i+1),lot:[late,seed(i),...(bars==='round' ? [-1,-1] as const : bars==='veiled' ? [-2,-2] as const : bars)]}
    }),
    copies('lanterns',new CylinderGeometry(.19,.15,.54,8),horn,lanterns.length,i=>{
      const {at,size=1,ink=gold,late=0}=lanterns[i]
      return {m:new Matrix4().makeScale(size,size,size).setPosition(...at),ink,gain:1.3,lot:[late,seed(i),0,0]}
    }),
    copies('pools',new IcosahedronGeometry(.5*1.18,1),spill,lamps.length,i=>{
      const l=lamps[i], {at:[x,y,z],reach=9,ink=gold,power=1,late=0,as,walls=0}=l
      return {m:new Matrix4().makeScale(2*reach,2*reach,2*reach).setPosition(x,y+lift(l),z),ink,gain:power,lot:[late,seed(i),as==='fire'?1:.12,walls]}
    },40),
    copies('glitter',new PlaneGeometry(1,1,1,24),glitter,wet.length,i=>{
      const l=wet[i], {at:[x,y,z],ink=gold,power=1,late=0,water,banks=0}=l
      return {m:new Matrix4().setPosition(x,y+lift(l),z),ink,gain:3.4*power,lot:[late,seed(i),banks,y+lift(l)-water!]}
    },41),
    fires.length ? light(rt,{
      flame:fires.flatMap(({at:[x,y,z],size=1,ink=ember}):Puff[]=>[
        {at:[x,y,z],w:.95*size,h:1.5*size,ink},{at:[x,y,z],w:.6*size,h:.95*size,ink}]),
      halo:fires.map(({at:[x,y,z],size=1,ink=ember}):Puff=>({at:[x,y+.5*size,z],w:4*size,h:4*size,ink})),
      spark:fires.flatMap(({at:[x,y,z],size=1}):Puff[]=>[0,1,2].map(k=>({at:[x+.1*k-.1,y+.4,z],w:.022*size,h:1.6*size,ink:[2.4,.9,.2]}))),
    }) : undefined,
    stands && (async()=>{
      const mesh=new Mesh(stands,new MeshBasicMaterial({color:0x4a3f38}) as Material)
      mesh.name='iron-night'
      await gpu.mesh(mesh,{site})
      root.add(mesh)
      own.push(mesh)
    })(),
  ])
  if(pools) {
    // It writes over the finished picture. Only what stands before the far side of the ball can lie in it,
    // so the card throws away sky and distance before the program runs.
    Object.assign(pools.material,{depthFunc:GreaterDepth,blending:CustomBlending,blendSrc:DstColorFactor,blendDst:OneFactor,blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor})
  }
  if(streaks) {
    streaks.frustumCulled=false
    Object.assign(streaks.material,{blending:CustomBlending,blendSrc:OneFactor,blendDst:OneFactor,blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor})
  }
  if(flames) { flames.removeFromParent(); root.add(flames) }
  rt.root.add(root)
  const off=rt.events.on('tick',()=>{ root.visible=gpu.frame.uSolar.value.y<.085 })
  return ()=>{
    off()
    flames?.put()
    root.removeFromParent()
    for(const m of own) { m.geometry.dispose(); (m.material as Material).dispose(); if(m instanceof InstancedMesh) m.dispose() }
  }
}
