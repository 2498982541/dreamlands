import { FrontSide, Group, Mesh, Sphere, Vector2, Vector3 } from 'three'
import type { MaterialFactory } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import type { Prototypes } from '../../regions/sentinels/prototypes.ts'
import { levels } from '../../regions/sentinels/range.ts'
import { flyFrames, frames, pageSize, plumage, restFrames } from './clip.ts'

const skin:MaterialFactory=({textures,uniforms})=>{
  const sheets=Array.from(textures).filter(([k])=>k.startsWith(plumage)).sort(([a],[b])=>a.localeCompare(b))
  for (const [i,[,texture]] of sheets.entries()) uniforms['sheet'+i]={value:texture}
  uniforms.pose={value:new Vector2()}
  return {
    side:FrontSide,discard:'bool clipped(){return false;}',
    vertex:`
      uniform vec2 pose;
      ${sheets.map((_,i)=>'uniform highp sampler2D sheet'+i+';').join('\n')}
      vec4 sampleAt(int index,int sheet) {
        ivec2 coord=ivec2(index%500,index/500);
        ${sheets.map((_,i)=>'if(sheet=='+i+') return texelFetch(sheet'+i+',coord,0);').join('\n')}
        return vec4(0.);
      }
      mat2x3 key(int id,int frame) {
        int offset=2*((id%${pageSize})*${frames}+frame);
        vec4 hi=sampleAt(offset,id/${pageSize});
        vec4 lo=sampleAt(offset+1,id/${pageSize});
        vec3 pos=(hi.xyz*256.+lo.xyz)*(255./2048.)-16.;
        vec3 norm=octDecode((vec2(hi.w,lo.w)*255.-128.)/127.);
        return mat2x3(pos,norm);
      }
      mat2x3 clip(int id,int start,int count,float phase) {
        float k=fract(phase)*float(count);
        return key(id,start+int(k))*(1.-fract(k))+key(id,start+(int(k)+1)%count)*fract(k);
      }
      void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
        mat2x3 a=clip(int(uv.x),0,${flyFrames},pose.x/2.4);
        mat2x3 b=clip(int(uv.x),${flyFrames},${restFrames},pose.x/4.);
        p=mix(b[0],a[0],pose.y);
        n=normalize(mix(b[1],a[1],pose.y));
        t=normalize(t-dot(t,n)*n);
        vTone=uv.y;
      }`,
    surface:`${realmGLSL}
      vec3 surface() {
        vec3 n=normalize(vNormal), eye=-normalize(vView);
        if(dot(n,eye)<0.) n=-n;
        float key=max(0.,dot(n,mat3(viewMatrix)*normalize(vec3(.19,.82,.48))));
        float rim=pow(1.-dot(n,eye),2.);
        float farBird=smoothstep(65.,620.,length(vView));
        float level=(.035+.9*key*key+.37*rim)*vTone+.31*farBird;
        float light=hatch(vChart,clamp(level,.01,.95),3.34);
        return vec3(.003)+(.24*level+.6*light)*mix(vec3(.63,.6,.54),vec3(.95,.84,.64),farBird);
      }`,
  }
}

export async function aviary(models:Pick<Prototypes,'use'>) {
  const shapes=await Promise.all(levels.map(i=>models.use(plumage+i,skin)))
  return function shantak(name:string) {
    const root=new Group(), pose=new Vector2()
    root.name=name
    for (const shape of shapes) {
      const level=shape.clone()
      level.traverse(m=>{
        if (!(m instanceof Mesh)) return
        // A packed chunk bounds only the bind pose, not the full wing beat.
        Object.assign(m,{boundingSphere:new Sphere(new Vector3(0,3,0),18)})
        m.onBeforeRender=()=>{
          m.material.uniforms.pose.value=pose
          m.material.uniformsNeedUpdate=true
        }
      })
      root.add(level)
    }
    function animate(time:number,spread:number,distance:number) {
      pose.set(time,spread)
      const level=distance<62 ? 0 : distance<190 ? 1 : distance<570 ? 2 : 3
      for(let i=0;i<4;i++) root.children[i].visible=i===level
    }
    return {root,animate}
  }
}
