import { cloudWind } from '../../render/clouds/wind.ts'
import { BackSide, DoubleSide, Group, InstancedMesh, Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry, Vector3, type DataTexture, type Texture } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { rockGLSL } from '../../render/look.ts'
import { materials } from '../../render/material-layout.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { ranges } from '../../stream/cells.ts'
import { release } from '../../travel/shapes.ts'
import { board, eye, flame, fur, horn, lit, post, purple, shale, slab, snow, soot, stone, straw, thread, tile } from './stone.ts'

export async function models(rt:SiteRuntime,factory:MaterialFactory) {
  const parts:Record<string,Group>={}
  const loose=(name:string)=>name.startsWith('scree')
  for(const bed of rt.root.children) if(loose(bed.name)) for(const cell of bed.children as InstancedMesh[]){
    const far=/boulder|slab|block/.test(bed.name)?120:46
    ranges.set(cell,d=>cell.visible=d<far)
  }
  await Promise.all(rt.root.children.filter(p=>!loose(p.name)).map(async p=>{
    const scene=await rt.use(p.name,factory)
    p.add(scene)
    parts[p.name]=scene
  }))
  return {parts,remove(){ for(const p of Object.values(parts)) p.removeFromParent() }}
}

// Standalone site views have no clipmap. Only the skirt outside the apron
// is visible there. Keep the shaft open in the monastery.
async function backdrop({root,gpu,site,textures}:SiteRuntime) {
  const grid=new PlaneGeometry(1,1,136,136)
  const relief=textures.get('land/0/0') as DataTexture
  const heights=new Float32Array(relief.image.data!.buffer)
  const coord=(i:number)=>Math.sign(i)*Math.abs(i)**2*.222
  for(let i=0;i<heights.length;i++){
    const x=coord(i%137-68),z=coord(Math.floor(i/137)-68)
    const below=Math.max(Math.abs(x),Math.abs(z))<60
    grid.attributes.position.setXYZ(i,x,heights[i]-(below?1.36:0),z)
  }
  grid.computeVertexNormals()
  const land=new Mesh(grid,new MeshBasicMaterial())
  land.name='distant-shelf'
  await gpu.mesh(land,{site,factory:ctx=>({...plain(ctx),
    vertex:'out vec3 place; void deform(inout vec3 p,inout vec3 n,inout vec3 t){place=p;}',
    discard:'in vec3 place; bool clipped(){return length(place.xz)<20.;}',
    surface:`${realmGLSL}
      vec3 surface(){
        vec2 q=place.xz;
        float a=fleck(q*vec2(.047,.19))+.53*fleck(q*vec2(.33,.81));
        float t=family(q.y+1.9*a,.17,4.);
        return vec3(.003)+uInks[0]*(.027+.42*t)*a;
      }`})})
  root.add(land)
  return land
}

// Stone fades into the bank between the first and the last of these metres.
export async function ceiling(rt:SiteRuntime,[near,far]:readonly [number,number]=[76,402]) {
  const {root,gpu,site}=rt
  const params=new URLSearchParams(location.search)
  const skirt=(params.has('shot')||params.has('fly')) && await backdrop(rt)
  const cloud=new Mesh(new SphereGeometry(76,24,12),new MeshBasicMaterial())
  cloud.name='cloud-lid'
  const opacity={value:1},metres={value:null as Texture|null}
  await gpu.mesh(cloud,{site,factory:ctx=>{
    ctx.uniforms.veil=opacity
    ctx.uniforms.metres=metres
    return {...plain(ctx),side:BackSide,alpha:'mist',
      surface:`${realmGLSL}
        uniform float veil,uTime;
        uniform sampler2D uNoise,metres;
        float mist;
${cloudWind}
        vec4 wind(vec2 p){return filteredNoise(uNoise,p);}
        vec3 surface(){
          vec3 d=normalize(transpose(mat3(viewMatrix))*vView);
          float depth=texelFetch(metres,ivec2(gl_FragCoord.xy),0).r;
          float r=depth*length(vView)/-vView.z;
          mist=veil*(r==0.?1.:smoothstep(${near}.,${far}.,r));
          d=cloudRay(d,uTime);
          float h=.5*(d.y+sqrt(d.y*d.y+.0013));
          vec2 layer=mat2(.73,.68,-.68,.73)*d.xz/(.18+h);
          vec2 q=vec2(layer.x*4.6,12.9*log(h+.041)+layer.y*1.83);
          vec4 bank=wind(q*.63);
          q+=1.23*(bank.rg-.5);
          vec4 curl=wind(q*1.46+bank.rg);
          q+=.72*(curl.gb-.5);
          vec4 fold=wind(q*3.94+curl.rg);
          vec4 fringe=wind(q*8.1+fold.rr);
          q+=.28*fold.rg+.126*fringe.ba;
          float edge=wind(q*vec2(1.,1.57)).b*.64+curl.g*.36;
          float top=smoothstep(.27,.80,edge);
          float line=1.-smoothstep(.0,.30,abs(edge-.55));
          float mass=(.09+bank.g*.61)*(.42*top+.52*line*line)*(.38+fold.g)*(.54+fringe.r);
          float sky=smoothstep(-.011,.054,d.y+bank.g*.013);
          float grain=wind(q*vec2(9.,17.)+fringe.rg).g*.6+fringe.a*.4;
          // Low, torn cloud with a sallow light behind it, brightest at the rim of the land.
          float rim=exp(-7.*h);
          float ink=mix(.004,.010+mass*(1.05+.75*rim)*(.62+.7*grain)*(.95-.5*h)+.05*rim*bank.g,sky);
          vec3 hue=mix(vec3(dot(uInks[1],vec3(.3,.6,.1))),uInks[1],.34+.36*smoothstep(.08,.5,ink));
          return .0025+hue*ink;
        }`}
  }})
  root.add(cloud)
  // The world resets visibility on each rebase. Nothing beyond the opaque
  // part of the bank contributes to either pass, even at the skyline.
  const stop=beforePlants(gpu,({targets,frame})=>{
    metres.value=targets.distance
    const game=window.dreamlands?.game
    if(frame!=='surface' || !game || !cloud.visible || opacity.value<1) return
    for(const {site,stream} of game.stream.entries)
      if(stream.root.position.length()>far+site.radius) stream.root.visible=false
  })
  return {
    set(eye:Vector3) {
      opacity.value=1-Math.max(0,Math.min(1,(eye.length()/site.radius-.66)*1.7))
      cloud.position.copy(eye)
      cloud.visible=opacity.value>0
    },
    dispose(){stop(); release(cloud); if(skirt) release(skirt)},
  }
}

const id=(name:keyof typeof materials)=>materials[name].layer
export const outside=`
  ${rockGLSL}
  // Yard of a windy plateau: frozen mud, ruts with ice water, old snow in the lee.
  Matter yard(vec3 p,vec3 n,bool white,out vec3 tilt) {
    vec3 other;
    float broad=fleck(p.xz*.19), fine=fleck(p.xz*.83+broad), grit=fleck(p.xz*3.7);
    float way=1.-smoothstep(.49,.93,vTone+.16*(fine-.5)+.10*(grit-.5));
    Matter m=laid(${id('frozenEarth')},1,p,n,1.3,tilt);
    m.colour*=vec3(.62,.58,.52);
    float loose=max(smoothstep(.55,.78,broad+.3*(fine-.5)),way*(1.-way)*3.2);
    if(loose>.06) {
      Matter s=laid(${id('scree')},1,p,n,1.2,other);
      s.colour*=vec3(.42,.42,.45);
      m=two(m,s,loose*.85,tilt,other);
    }
    if(way>.06) {
      Matter s=laid(${id('path')},1,p,n,1.,other);
      s.colour=vec3(grey(s.colour))*vec3(.44,.40,.35);
      m=two(m,s,way*.9,tilt,other);
    }
    float hollow=broad*.55+fine*.35+.28*(.5-m.height);
    wetness=smoothstep(.55,.66,hollow+.10*way)*(1.-smoothstep(.02,.10,1.-n.y))*(.35+.65*way);
    if(wetness>0.) { tilt*=1.-.9*wetness; m.colour*=1.-.45*wetness; }
    float lies=smoothstep(.0,.10,(1.-broad)*.50+.34*fine-.50+.20*(1.-occlusion())+.14*(.5-m.height)-.25*way+(white?.35:0.));
    if(lies>0.) {
      Matter s=laid(${id('snow')},1,p,n,1.6,other);
      s.colour*=.50;
      m=two(m,s,lies,tilt,other*.7);
      wetness*=1.-lies;
    }
    return m;
  }
  vec3 outside(int k, vec3 p, vec3 n, float edge) {
    settle();
    if(k==${thread}) return mix(vec3(.092,.058,.142),vec3(.65,.49,.56),.31*fleck(vChart*vec2(2.6,8.6))+.62*max(0.,n.y))*vTone;
    if(k==${eye}) return vec3(.86,.46,.14);
    mat3 V=mat3(viewMatrix);
    vec3 g=V*n, flow=normalize(vFlow), N=g;
    vec2 q=vChart;
    #ifdef HAMLET
      if(k==${flame}) return mix(vec3(2.83,.29,.012),vec3(4.2,1.99,.19),vTone);
      if(k==${lit}) {
        // Horn panes before a tallow light: yellow in the middle, dirty in the corners.
        vec2 e=min(vUv,1.-vUv);
        float worn=smoothstep(.0,.5,min(e.x,e.y))*.55+.45*fleck(q*7.+vTone*31.);
        return mix(vec3(.55,.33,.12),vec3(1.55,1.18,.62),worn)*vTone;
      }
    #endif
    Matter m;
    if(k==${snow} || k==${shale}) {
      px=dFdx(p); py=dFdy(p);
      vec3 tilt;
      m=yard(p,n,k==${snow},tilt);
      N=normalize(g+V*tilt*1.2);
    } else {
      int layer=${id('granite')};
      float scale=1.1;
      vec3 stain=vec3(.40,.40,.42);
      if(k==${slab}) { layer=${id('strata')}; scale=2.6; stain=vec3(.92,.92,.95); }
      if(k==${stone}) { layer=${id('strata')}; scale=3.; stain=vec3(.72,.72,.74); }
      if(k==${soot}) { layer=${id('soot')}; stain=vec3(.35); }
      if(k==${board}) { layer=${id('timber')}; stain=vec3(1.7,1.62,1.5); }
      if(k==${post}) { layer=${id('oakBark')}; scale=1.; stain=vec3(1.8,1.66,1.5); }
      if(k==${tile}) { layer=${id('granite')}; scale=1.8; stain=vec3(.36,.35,.36); }
      if(k==${purple}) stain=vec3(.42,.17,.62);
      if(k==${fur}) m=Matter(vec3(.075,.06,.045)*vTone,.5,vec3(0.,0.,1.),.9,1.);
      else if(k==${horn}) m=Matter(vec3(.34,.27,.17)*vTone,.5,vec3(0.,0.,1.),.45,1.);
      else if(k==${straw}) m=Matter(mix(vec3(.10,.075,.035),vec3(.30,.235,.125),vUv.y)*vTone,.5,vec3(0.,0.,1.),.8,1.);
      else {
        m=matter(layer,(k==${board}||k==${post} ? q.yx : q)/scale+vTone*7.);
        if(k==${board}||k==${post}) m.normal.xy=m.normal.yx;
        // Cold daylight leaves little red in stone and weathered wood.
        m.colour=mix(vec3(grey(m.colour)),m.colour,k==${board}||k==${post} ? .5 : .3);
        m.colour*=stain*(.6+.7*vTone);
        if(k==${slab}) {
          // Broken arrises, and lime daub that still holds in the upper courses.
          vec2 e=min(vUv,1.-vUv);
          float worn=1.-smoothstep(.0,.10,min(e.x*1.7,e.y)+.07*(m.height-.5));
          m.colour*=1.+.5*worn*m.height;
          vec2 wall=vec2(p.x+.7*p.z,p.y);
          float held=.55*fleck(wall*.62)+.30*fleck(wall*1.9)+.11*fleck(wall*6.)+.07*fleck(wall*19.)+.10*(m.height-.5)+.05*clamp(p.y,-1.,3.);
          float daub=smoothstep(.525,.54,held);
          if(daub>0.) {
            Matter lime=matter(${id('daub')},wall/1.3);
            lime.colour=vec3(grey(lime.colour))*vec3(.66,.61,.53)*(.6+.7*fleck(wall*vec2(3.,.4)));
            float rim=1.-smoothstep(.54,.562,held);
            m=Matter(mix(m.colour,lime.colour*(1.+.22*rim),daub),m.height,normalize(mix(m.normal,lime.normal+vec3(0.,-.5*rim,0.),daub)),
              mix(m.rough,.9,daub),mix(m.cavity,lime.cavity,daub));
          }
        }
        N=bumped(m,g,flow);
      }
      if(k!=${fur} && k!=${horn} && k!=${straw} && k!=${snow} && k!=${shale}) {
        aged(m,N,g,p,99.);
        // Snow slides from the steep courses and lies on the lowest.
        if(k==${tile} || k==${stone} || k==${post}) {
          float drift=fleck(p.xz*1.3+p.y)*.62+.38*fleck(p.xz*4.7);
          float lies=smoothstep(.0,.09,n.y-1.06+.62*drift+.16*(1.-m.cavity));
          m.colour=mix(m.colour,vec3(.56,.60,.66),lies);
          N=normalize(mix(N,g,.6*lies));
          m.rough=mix(m.rough,.6,lies);
        }
      }
    }
    #ifdef HAMLET
      vec2 toFire=p.xz-vec2(0.,-19.);
      float r=length(toFire);
      float glow=2.3/(1.+.142*r*r)*(.86+.11*sin(time*5.8)+.06*sin(11.*time));
      float light=max(0.,dot(n,normalize(vec3(-toFire.x,.9-p.y,-toFire.y))));
      if(k==${shale}){
        float shadow=0.;
        for(int i=0;i<7;i++){
          vec2 d=feet[i];
          float t=dot(d,toFire)/dot(d,d);
          float w=length(toFire-d*t);
          shadow=max(shadow,(1.-smoothstep(.12,.42+.053*t,w))*smoothstep(.87,1.05,t)*(1.-smoothstep(2.1,4.9,t)));
        }
        light=(.35+.65*light)*(1.-.93*shadow);
      }
      lampLight+=vec3(1.9,.72,.12)*glow*light;
    #endif
    vec3 c=lightUp(m,N,g,flow,k==${snow} || k==${shale} ? p.xz : q);
    if(k==${purple}) c+=vec3(.05,.015,.075)*edge;
    float d=length(vView);
    // The plateau goes out a stone's throw from the huts.
    if(k==${snow} || k==${shale}) c*=1.-.86*smoothstep(22.,120.,d);
    return mix(c,uHorizon*.045,smoothstep(48.,760.,d));
  }`

export function print(time:{value:number},feet?:{value:Float32Array}):MaterialFactory {
  return ctx=>{
    ctx.uniforms.time=time
    ctx.uniforms.base={value:new Vector3(...ctx.site.origin)}
    if(feet) ctx.uniforms.feet=feet
    return {...plain(ctx),side:DoubleSide,
      vertex:`uniform float time;
        void deform(inout vec3 p,inout vec3 n,inout vec3 t){
          if(vInk==${flame}){
            p.x+=.086*sin(5.36*time+4.*p.y);
            p.z+=.076*cos(4.1*time+6.3*p.y);
            p.y+=.106*sin(10.*time+6.*p.x);
          }
        }`,
      surface:`${realmGLSL}
        uniform float time;
        uniform vec3 uWorldEye,base;
        ${feet?'#define HAMLET\nuniform vec2 feet[7];':''}
        ${outside}
        vec3 surface(){
          mat3 inv=transpose(mat3(viewMatrix));
          vec3 N=normalize(vNormal)*(gl_FrontFacing?1.:-1.);
          vec3 p=(uWorldEye-base)+inv*vView;
          return outside(vInk,p,inv*N,pow(max(0.,1.-abs(dot(N,normalize(vView)))),3.));
        }`}
  }
}
