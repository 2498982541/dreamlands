import { DoubleSide, Float32BufferAttribute, Group, MathUtils, Vector4 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { SiteDef } from '../../core/site.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { realmGLSL, tools } from '../../render/realms/index.ts'
import type { Resources } from '../../render/resources.ts'
import { Shapes, release, tau, upload } from '../../travel/shapes.ts'
import type { Simulation } from '../../travel/simulation.ts'

const chestnut=0x955236, shadow=0x4a3029, russet=0xc37942, cream=0xf0d39b, ivory=0xffedc9, black=0x140f15
function deer(stag:boolean) {
  const hide=stag?chestnut:russet
  let m=new Shapes()
  const parts:Shapes[]=[]
  const spine=[
    [-.76,.96,.012,.015],[-.705,.916,.151,.186],[-.58,.921,.218,.237],
    [-.447,.899,.245,.246],[-.317,.887,.215,.219],[-.2,.862,.2,.208],
    [-.043,.841,.226,.246],[.12,.842,.229,.271],[.29,.862,.221,.282],
    [.427,.91,.189,.271],[.527,.923,.143,.177],[.62,.901,.027,.069],
  ]
  m.grid(22,spine.length-1,(u,v)=>Math.cos(tau*u)<-.6?cream:v<.12?ivory:Math.cos(tau*u)>.91?chestnut:hide,(u,v)=>{
    const [z,y,w,h]=spine[Math.round(v*(spine.length-1))]
    return [w*Math.sin(tau*u),y+h*Math.cos(tau*u),z]
  })
  m.grid(10,5,(u)=>u<.5?ivory:hide,(u,v)=>[-.022*v+.058*(1-v*v)*Math.cos(u*tau),1.097-.258*v,-.658-.156*v+.09*(1-v*v)*Math.sin(tau*u)])
  const end=()=>{ parts.push(m); m=new Shapes() }
  end()
  for(const side of [-1,1]) for(const rear of [false,true]) {
    const x=side*.138,z=(rear?-.46:.37)+side*(rear?.096:-.047)
    const profile=[
      [.005,.02,.043,.079],[.051,.017,.048,.066],[.092,-.018,.034,.047],[.143,-.044,.027,.034],
      [.19,-.045,.034,.043],[.24,-.054,.027,.029],[.352,rear?-.105:-.024,.028,.038],
      [.426,rear?-.125:-.01,.041,.049],[.496,rear?-.106:-.01,.04,.052],
      [.589,rear?-.005:-.021,.037,.047],[.675,rear?.06:-.065,.056,.079],
      [.76,rear?.054:-.05,.091,.133],[.84,.023,.117,.15],[.96,.026,.113,.149],[1.08,0,.064,.089],
    ]
    m.grid(11,profile.length-1,(u,v)=>v<.2?shadow:v<.39?cream:Math.sin(tau*u)*side<-.5&&v<.66?cream:hide,(u,v)=>{
      const [y,d,w,h]=profile[Math.round(v*(profile.length-1))]
      return [x+w*Math.sin(tau*u),y,z+d+h*Math.cos(tau*u)]
    })
    end()
  }
  const neck=[
    [.3,.86,.11,.12],[.41,1.02,.15,.17],[.531,1.16,.146,.195],[.594,1.305,.115,.138],
    [.616,1.454,.102,.105],[.645,1.516,.097,.128],[.739,1.54,.105,.126],
    [.808,1.525,.091,.088],[.892,1.491,.067,.074],[.978,1.467,.047,.052],
  ]
  m.grid(18,neck.length-1,(u,v)=>v>.96?black:Math.sin(tau*u)>.66?cream:v<.55&&stag?shadow:hide,(u,v)=>{
    const i=Math.round((neck.length-1)*v),[z,y,w,h]=neck[i]
    const a=neck[Math.max(0,i-1)],b=neck[Math.min(neck.length-1,i+1)]
    const r=Math.atan2(b[0]-a[0],b[1]-a[1]),q=h*Math.sin(tau*u)
    return [w*Math.cos(tau*u),y-q*Math.sin(r),z+q*Math.cos(r)]
  })
  m.oval(black,[0,1.483,.972],[.056,.044,.048],10)
  for(const s of [-1,1]) {
    m.oval(cream,[s*.097,1.548,.767],[.024,.04,.049],8)
    m.oval(black,[s*.112,1.551,.774],[.019,.029,.029],8)
    m.oval(ivory,[s*.13,1.559,.775],[.004,.006,.006],4)
    for(const facing of [-1,1]) m.grid(6,8,(u)=>facing<0||u<.12||u>.88?hide:cream,(u,v)=>[
      s*(.052+.219*v+.11*(u-.5)*Math.sin(v*Math.PI)),1.562+.22*v-.091*(u-.5)*Math.sin(v*Math.PI),
      .682-.084*v+.061*(2*u-1)**2*Math.sin(v*Math.PI)+facing*.011,
    ])
    if(!stag) continue
    const beam=[
      [.067,1.634,.738,.033],[.118,1.789,.687,.028],[.201,1.902,.601,.025],
      [.29,2.033,.53,.019],[.32,2.122,.488,.014],[.353,2.215,.496,.005],
    ]
    for(let i=1;i<beam.length;i++){
      const [x,y,z,r]=beam[i-1],[u,v,w,t]=beam[i]
      m.rod(i>3?cream:0x987557,[s*x,y,z],[s*u,v,w],r,t,8)
      if(i<5) {
        const h=i===1?.218:.163
        m.rod(0xc49c72,[s*x,y,z],[s*(x+.016),y+h*.6,z+.09],r*.81,r*.49,7)
        m.rod(ivory,[s*(x+.016),y+h*.6,z+.09],[s*(x+.044),y+h,z+.136],r*.49,.002,7)
      }
    }
  }
  const mesh=m.mesh(stag?'road-stag':'road-hind')
  mesh.geometry=mergeGeometries([...parts.map(s=>s.mesh('deer').geometry),mesh.geometry].map((g,i)=>{
    const part=new Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(i),1)
    return g.setAttribute('part',part)
  }))
  mesh.userData.pose={value:new Vector4()}
  mesh.userData.foot={value:new Vector4()}
  return mesh
}

export async function harts(gpu:Resources,site:SiteDef,sim:Simulation) {
  const root=new Group(), herd=[deer(true),deer(false)]
  root.name='road-garden'
  root.add(...herd)
  await upload(root,gpu,site,({object,uniforms})=>{
    uniforms.pose=object.userData.pose
    uniforms.foot=object.userData.foot
    uniforms.tool={value:tools.fur}
    return {side:DoubleSide,discard:'bool clipped(){return false;}',
      vertex:`
        in vec3 pigment;
        uniform vec4 pose,foot;
        in float part;
        mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
        void deform(inout vec3 p,inout vec3 n,inout vec3 t){
          vColour=pigment;
          vChart=p.zy;
          if(part==5.){
            vec3 pivot=vec3(0.,.94,.37);
            p-=pivot;
            mat2 graze=turn(pose.x), watch=turn(pose.y);
            p.yz=graze*p.yz;
            p.xz=watch*p.xz;
            n.yz=graze*n.yz;
            n.xz=watch*n.xz;
            p+=pivot;
            p.y-=.125*smoothstep(0.,1.66,pose.x);
            p.z+=.14*smoothstep(0.,1.66,pose.x);
          } else if(part>0.) p.y+=foot[int(part)-1]*(1.-smoothstep(.16,.68,p.y));
          else p.x*=1.+pose.z;
          t=normalize(cross(n,vec3(.04,.05,1.)));
        }`,
      surface:realmGLSL+`
        vec3 surface(){
          settle();
          vec3 n=normalize(vNormal);
          if(!gl_FrontFacing)n=-n;
          return aired(lightUp(Matter(vColour,.58,vec3(0.,0.,1.),.8,1.),n,n,normalize(vFlow),vChart));
        }`}
  })
  const height=(x:number,z:number)=>sim.world.contact.terrain.sample('surface',x,z).height
  const off=beforePlants(gpu,f=>{
    if(!root.parent) f.scene.add(root)
    if(!root.visible) return
    const t=f.uniforms.uTime.value/30, [ex,ey,ez]=f.eye
    for(const [i,m] of herd.entries()) {
      const a=-1855-3.7*i,b=2590-1.7*i
      m.visible=f.frame==='surface'&&Math.hypot(ex-a,ez-b)<320
      if(!m.visible) continue
      const dx=sim.position.x-a,dz=sim.position.z-b,range=Math.hypot(dx,dz)
      const watch=1-MathUtils.smoothstep(range,6,17), escape=1-MathUtils.smoothstep(range,2,6)
      const yaw=(i?1.19:-.49)+.11*Math.sin(t*.56+i)
      const x=a-escape*dx,z=b-escape*3.8,y=height(x,z)
      const s=Math.sin(yaw),c=Math.cos(yaw),size=i?.97:1.16
      for(let j=0;j<4;j++) {
        const side=j<2?-1:1
        const u=side*.138*size, v=(j%2?-.46+side*.096:.37-side*.047)*size
        m.userData.foot.value.setComponent(j,(height(x+u*c+v*s,z-u*s+v*c)-y)/size)
      }
      const graze=MathUtils.smoothstep(Math.sin(.32*t+i*3.1),-.4,.72)*(1-watch)
      m.userData.pose.value.set(graze*1.817-.18*watch,-Math.sin(Math.atan2(dx,dz)-yaw)*watch*.86,.025*Math.sin(2.1*t+i),0)
      m.position.set(x-ex,y-ey,z-ez)
      m.rotation.y=yaw
      m.scale.setScalar(size)
      m.updateMatrixWorld()
    }
  })
  return ()=>{off();release(root)}
}
