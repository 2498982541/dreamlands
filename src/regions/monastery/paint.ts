import { DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, Vector3 } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { outside } from '../leng/print.ts'
import { flame, gold, hem, ivory, mural, pit, relief, silk, slab, soot, stain } from '../leng/stone.ts'
import { pages as count, paving } from './plan.ts'

export async function pigments(rt:SiteRuntime) {
  const pages=await Promise.all(Array.from({length:count},async (_,i)=>{
    const {data,width,height}=(rt.textures.get('annals-'+i+'/0/0') as DataTexture).image
    const sheet=new DataTexture(data,width,height)
    sheet.generateMipmaps=true
    sheet.minFilter=LinearMipmapLinearFilter
    sheet.magFilter=LinearFilter
    await rt.gpu.texture(sheet,Math.ceil(width*height*4*4/3))
    return sheet
  }))
  const lamp={value:new Vector3()}, lift={value:0}, power={value:1}, time={value:0}
  const factory:MaterialFactory=ctx=>{
    const outer=['windowless','monoliths','far','ice','apron'].includes(ctx.object.name)
    const scenes=ctx.object.name==='maze' || ctx.object.name==='dome'
    Object.assign(ctx.uniforms,{lamp,lift,power,time,base:{value:new Vector3(...rt.site.origin)},pages:{value:pages}})
    return {...plain(ctx),side:DoubleSide,
      vertex:ctx.object.name==='yellow-mask' ? `uniform float lift;
        void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
          if(vInk!=${ivory}){
            float f=lift*smoothstep(-.24,.23,p.x)*(1.-smoothstep(-.18,.39,p.y))*smoothstep(-.21,.29,p.z);
            p.y+=f*.42;
            p.z+=f*.135;
          }
        }` : plain(ctx).vertex,
      surface:`${realmGLSL}
        uniform vec3 uWorldEye,base,lamp;
        uniform float power,time;
        ${scenes?'#define FRESCO':''}
        ${outer?outside:interior}
        vec3 surface(){
          mat3 inv=transpose(mat3(viewMatrix));
          vec3 N=normalize(vNormal)*(gl_FrontFacing?1.:-1.);
          vec3 p=(uWorldEye-base)+inv*vView;
          return ${outer?'outside':'inside'}(vInk,p,inv*N,pow(max(0.,1.-abs(dot(N,normalize(vView)))),3.));
        }`}
  }
  return {factory,lamp,lift,power,time,dispose(){pages.forEach(p=>p.dispose())}}
}

const interior=`
#ifdef FRESCO
uniform sampler2D pages[${count}];
vec3 painting(int i, vec2 p, vec2 dx, vec2 dy){
  ${Array.from({length:count-1},(_,i)=>'if(i=='+i+') return textureGrad(pages['+i+'],p,dx,dy).rgb;').join('\n')}
  return textureGrad(pages[${count-1}],p,dx,dy).rgb;
}
#endif
vec3 inside(int k, vec3 p, vec3 n, float rim) {
  vec3 ray=lamp-p;
  float r=length(ray);
  float facing=max(0.,dot(n,normalize(ray)));
  float d=length(vView);
  float hall=1.-smoothstep(10.,13.,length(p.xz-vec2(-9.,0.)));
  // The vault gathers a much weaker second reflection from the lamp.
  float light=power*(1.19/(1.+.084*r*r)+.046*hall);
  float detail=1.-smoothstep(9.,16.,d);
  float a=(.109+.55*facing+.102*rim)*vTone;
  vec2 q=vChart;
  float vein=fleck(q*vec2(.69,2.74));
  float fine=fleck(q*vec2(3.82,11.2));
  a*=.51+.57*vein+.29*fine;
  vec3 ink=mix(vec3(.82,.65,.42),vec3(1.,.583,.068),hall);
  vec3 tool=vec3(4.2,.134,.89);
  vec2 uv=vUv,dx=dFdx(uv),dy=dFdy(uv);
  q.y+=.092*vein+.026*fine;
  if(k==${paving}){
    vec2 uv=p.xz/vec2(1.61,.91)+vec2(.031*vein,.027*fine);
    uv.x+=floor(uv.y)*.5;
    vec2 t=abs(fract(uv)-.5);
    float joint=smoothstep(.467,.497,max(t.x,t.y));
    float chip=fleck(p.xz*vec2(1.2,8.));
    a=(.021+.097*chip*chip+.073*facing+.023*hall)*(.73+.36*vein);
    a*=mix(.81,1.-.86*joint,detail);
    a*=.73+.45*latticeNoise(floor(uv));
    q=p.xz;
    q.y+=.116*vein+.056*chip;
    float around=length(p.xz-vec2(-9.,0.));
    float radial=family(around+.013*chip,.23,5.14);
    a+=.079*radial*(1.-smoothstep(4.,8.,around));
    tool=vec3(4.05,.056,.62);
  }
  if(k==${slab}){
    vec2 t=min(uv,1.-uv);
    a+=.23*(1.-smoothstep(.0,.06,min(t.x,t.y)+.027*(fine-.5)));
  }
  if(k==${stain}) {
    float blood=smoothstep(.49,.64,.54*fleck(p.xz*4.)+.46*fleck(p.xz*10.+p.y*.82));
    ink=mix(ink,vec3(.248,.031,.016),blood);
    a*=.84;
  }
  if(k==${pit}) return vec3(.00012);
  if(p.y<-.05) a*=exp(1.44*p.y);
  if(k==${soot}) a*=.054;
  if(k==${flame}) return vec3(3.,1.81,.26)*power;
  #ifdef FRESCO
  if(k==${relief} || k>=${mural}){
    int i=k==${relief} ? int(mod(floor(atan(p.x+9.,p.z)*1.91+.5),5.)) : k-${mural};
    vec3 c=painting(i,uv,dx,dy);
    if(k==${relief}){
      float v=dot(c,vec3(.3,.61,.09));
      vec3 neighbour=painting(i,uv+vec2(.003,-.006),dx,dy);
      a=(.012+.66*v+max(0.,v-dot(neighbour,vec3(.3,.61,.09))))*(.49+.58*facing);
      light*=1.37;
    } else {
      float leaf=.38+.41*vein+.18*fine;
      ink=c*c*vec3(1.14,1.11,1.22);
      a=(.53+.34*facing)*leaf;
      light*=1.18;
      q.y+=.089*vein+.076*fine+.046*c.g;
    }
    tool=vec3(4.72,.14,.76);
  }
  #endif
  if(k==${gold} || k==${silk} || k==${hem} || k==${ivory}){
    float sheen=pow(max(0.,dot(n,normalize(normalize(ray)+normalize(uWorldEye-base-p)))),13.);
    a=.073+.55*facing+.42*sheen+.15*rim;
    ink=vec3(1.14,.642,.056);
    if(k==${ivory}) {ink=vec3(1.55,1.37,1.14); light*=1.93;}
    if(k==${silk} || k==${hem}) {
      ink=vec3(1.44,.872,.058);
      light*=1.53+2.12*smoothstep(5.,16.,r);
      float fold=sin((p.y-1.2)*21.+4.*sin(2.88*p.x)+p.z*8.);
      if(p.y<2.37) a*=.81+.21*fold;
      q.y+=.014*fold;
      float h=p.y+.079*sin(p.x*3.7+p.z*3.);
      vec2 motif=vec2(3.*(p.x+p.z*.61),4.34*h);
      float m=abs(fract(motif.x)-.5)+abs(fract(motif.y)-.5);
      float red=(1.-smoothstep(.047,.096,abs(m-.29)))*bandwidth(motif);
      if(k==${hem}) red=1.-red;
      if(p.y<2.17) ink=mix(ink,vec3(.92,.078,.024),red*detail);
    }
    tool=vec3(4.47,.058,.54);
    a*=vTone;
  }
  float line=incision(q,clamp(a,.009,.93),tool);
  if(k==${gold}) line*=1.23;
  float black=.0013;
  float wash=k>=${mural}?.24:.07;
  return (black+ink*mix(line,a,wash))*light;
}`
