import { loadBinary } from '../stream/binary.ts'
import { InterleavedBuffer, InterleavedBufferAttribute, FrontSide, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import { geometryOf, native, short, step } from '../core/mesh.ts'
import type { Chunk } from '../core/assets.ts'
import { animator, type Gesture, type Floor } from '../creatures/dreamer/animation.ts'
import type { Model } from '../creatures/dreamer/data.ts'
import type { MaterialFactory } from '../render/material.ts'
import { materials } from '../render/material-layout.ts'
import { engraved } from '../render/realms/country.ts'
import { realmGLSL } from '../render/realms/index.ts'
export type { Gesture }

const base='/dreamer/'
const model:Model=await (await fetch(base+'model.json')).json()
const bytes=(name:string)=>loadBinary(base+name)
const [keys,levels]=await Promise.all([
  bytes('keys.bin').then(b=>new Float32Array(b)),
  Promise.all(model.levels.map(level=>Promise.all(level.map(async c=>({chunk:c,data:await bytes(c.path)}))))),
])

function figure(chunk:Chunk,data:ArrayBuffer) {
  const g=geometryOf(chunk,data)
  const skin=new InterleavedBuffer(new Uint8Array(data,g.attributes.uv.array.byteOffset,chunk.vertices*8),8)
  g.deleteAttribute('uv')
  g.setAttribute('joints',new InterleavedBufferAttribute(skin,4,0))
  g.setAttribute('weights',new InterleavedBufferAttribute(skin,4,4,true))
  native(g,'position','joints')
  g.userData.offset=new Vector3(...chunk.offset)
  const mesh=new Mesh(g,new MeshBasicMaterial())
  mesh.frustumCulled=false
  mesh.name='dreamer'
  return mesh
}

const surface=realmGLSL+engraved+`
  uniform vec3 styles;
  uniform int uLayer;
  vec3 surface(){
    vec3 n=normalize(vNormal), t=normalize(vFlow), eye=-normalize(vView);
    if(dot(n,eye)<0.) n=-n;
    vec3 p=worldAt();
    settle();
    gloom=styles.x;
    graven=styles.x*engraved(p,uLayer);
    loaded=.8*oiled(p,uLayer);
    // Boots and straps are brown, everything woven is not.
    int layer=vColour.r>1.35*vColour.b ? ${materials.leather.layer} : ${materials.wool.layer};
    Matter m=matter(layer,vChart);
    m.colour=dyed(m.colour,meanOf(layer),vColour*mix(.75,1.,gloom),.95);
    brush=layer==${materials.leather.layer} ? .2 : .8;
    ridge=.4;
    vec3 c=lightUp(m,bumped(m,n,t),n,t,vChart*vec2(.45,1.));
    c+=gloom*pow(1.-abs(dot(n,eye)),5.)*.10*uHorizon*sunlit(vView,n);
    return aired(c);
  }`

export function dreamer() {
  const motion=animator(model,keys)
  const opacity={value:1}
  const root=new Group(), styles=new Vector3(0,1,0)
  const meshes=levels.map(level=>{
    const group=new Group()
    for(const {chunk,data} of level) group.add(figure(chunk,data))
    root.add(group)
    return group
  })
  const factory:MaterialFactory=({object,uniforms})=>{
    uniforms.uOffset.value=object.geometry.userData.offset
    uniforms.previousBones={value:motion.matrices.slice()}
    uniforms.bones={value:motion.matrices}
    uniforms.opacity=opacity
    uniforms.styles={value:styles}
    uniforms.uShadowFloor.value=.095
    const ink=uniforms.uInks.value
    ink[0].setHex(0x90a5bf)
    ink[1].setHex(0xe7d9b9)
    ink[2].setHex(0xfff3dd)
    return {
      side:FrontSide,discard:`
        uniform float opacity;
        bool clipped(){
          return opacity < fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        }`,
      vertex:`
        in vec4 joints,weights;
        in vec2 strokeUv,normalOct;
        in vec3 color,flow;
        uniform mat4 previousBones[${model.bones.length}];
        uniform mat4 bones[${model.bones.length}];
        void deform(inout vec3 p,inout vec3 n,inout vec3 t){
          ivec4 j=ivec4(joints*255.+.5);
          mat4 skin=bones[j.x]*weights.x+bones[j.y]*weights.y+
                    bones[j.z]*weights.z+bones[j.w]*weights.w;
          #ifdef MOTION_PASS
            mat4 last=previousBones[j.x]*weights.x+previousBones[j.y]*weights.y+previousBones[j.z]*weights.z+previousBones[j.w]*weights.w;
            velocity=mat3(previousModel)*((last-skin)*vec4(p*${short*step}+uOffset,1.)).xyz;
          #endif
          p=(skin*vec4(p*${short*step}+uOffset,1.)).xyz;
          n=mat3(skin)*octDecode(normalOct);
          t=mat3(skin)*octDecode(flow.xy);
          vInk=1; vColour=color; vChart=strokeUv; vCurvature=flow.z;
        }`,
      surface,
    }
  }

  function animate(action:Gesture,time:number,metres:number,speed:number,wind:number,wake:number,floor?:Floor,cycle?:number) {
    const {x,y,z}=root.position
    const d=Math.hypot(x,y+1.45,z)
    opacity.value=Math.max(0,Math.min(1,(d-.35)/.65))
    meshes[0].visible=d<4.75
    meshes[1].visible=d>=4.75 && d<18
    meshes[2].visible=d>=18
    return motion.animate(action,time,metres,speed,wind,wake,root.rotation.y,floor,cycle)
  }
  return {root,animate,factory,styles}
}
