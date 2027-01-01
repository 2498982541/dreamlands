import { FrontSide, Vector3 } from 'three'
import { stableId } from '../../core/random.ts'
import type { Attach } from '../../core/site.ts'
import type { MaterialFactory } from '../../render/material.ts'
import { release, upload } from '../../travel/shapes.ts'
import { galley } from '../../vehicles/galley.ts'
import { painted } from '../../vehicles/paint.ts'
import { brush, names, shoals } from './shoals.ts'

const absence:MaterialFactory=({uniforms})=>{
  uniforms.uId.value=stableId('outer-void/lurker')
  return {
    side:FrontSide,
    vertex:`
      uniform vec3 uWorldEye;
      uniform float uWaveTime;
      out vec3 body;
      void deform(inout vec3 p,inout vec3 n,inout vec3 t){
        body=p;
        vec3 seed=uWorldEye+modelMatrix[3].xyz;
        float beat=uWaveTime*.83+seed.x*.041;
        float feel=smoothstep(4.,20.,length(p));
        float finger=smoothstep(20.,27.,-p.z);
        float curl=beat+p.z*.32+p.y*.235;
        p.z+=sin(beat+p.x*.27)*(.85-.79*finger);
        p.y+=feel*(1.35-1.23*finger)*cos(curl*.68+p.x*.17);
        p.x+=feel*(2.32-1.91*finger)*sin(curl);
        p.xz*=1.+.093*sin(beat+p.y*.19)*(1.-finger);
      }`,
    discard:'bool clipped(){return false;}',
    surface:`
      uniform vec3 uWorldEye,uTraveller;
      uniform mat4 viewMatrix;
      uniform sampler2D uNoise;
      uniform float uWaveTime;
      in vec3 body;
      vec4 soft(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return textureLod(uNoise,(i+f+.5)/128.,0.); }
      vec3 surface(){
        vec3 p=uWorldEye+vView*mat3(viewMatrix);
        vec3 n=normalize(vNormal);
        float edge=pow(1.-abs(dot(normalize(vView),n)),3.);
        float red=1.-smoothstep(3.,7.,distance(p,uTraveller));
        // Now and then a breath of starlight goes over the hide and is lost again.
        vec2 q=vec2(body.x+.6*body.y,body.z-.5*body.y);
        vec4 wide=soft(q*.16), hide=soft(q*vec2(1.7,.7)+3.*wide.xy);
        float fold=.55*hide.r+.45*soft(q*vec2(4.3,2.1)+2.*hide.gb).g;
        float way=dot(p,vec3(.031,.043,-.027))+3.4*wide.r-uWaveTime*.55;
        float breath=pow(.5+.5*sin(way),5.);
        float lean=max(0.,dot(n*mat3(viewMatrix),normalize(vec3(-.35,.72,.6))));
        float skin=lean*lean*smoothstep(.30,.78,fold)+.35*edge;
        vec3 light=mix(vec3(.10,.14,.25),vec3(.20,.17,.21),wide.g)*skin*(.012+.34*breath);
        return light+vec3(.24,.032,.016)*red*edge;
      }`,
  }
}

export const attach:Attach=async rt=>{
  const {root,events,gpu,site}=rt
  const models=await Promise.all(names.map(async name=>Promise.all(
    [name,name+'-distant'].map(part=>rt.use(part,absence)))))
  const shoal=shoals().flatMap((pack,i)=>pack.map(matrix=>{
    const members=models[i].map(part=>{
      const body=part.clone()
      body.applyMatrix4(matrix)
      root.getObjectByName(names[i])!.add(body)
      return body
    })
    return {members,reach:matrix.getMaxScaleOnAxis()*68}
  }))
  const args=new URLSearchParams(location.search)
  const view=site.views[Number(args.get('view'))]
  const eye=new Vector3(...view.eye)
  const still=args.has('shot')||args.has('fly')
  const ship=still && galley(true)
  if(ship) {
    const near=view.name==='blind-fingers'
    ship.root.position.fromArray(near ? [brush[0],81.48,0] : [421,276,0])
    ship.root.rotation.set(near?0:-.12,Math.PI*.5,0,'YXZ')
    ship.animate(1.47,0)
    await upload(ship.root,gpu,site,painted())
    root.add(ship.root)
    gpu.frame.uTraveller.value.copy(ship.root.position)
    gpu.frame.uRealm.value.set(1,0,0)
  }
  const off=events.on('tick',()=>{
    if(window.dreamlands) eye.copy(window.dreamlands.eye)
    for(const {members:[near,far],reach} of shoal) {
      const d=eye.distanceTo(near.position)
      near.visible=d<reach
      far.visible=!near.visible
    }
  })
  return ()=>{
    off()
    if(ship) release(ship.root)
    for(const {members} of shoal) for(const body of members) body.removeFromParent()
  }
}
