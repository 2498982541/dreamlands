import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { random } from '../../core/random.ts'

// Hearth smoke, thin enough to see the evening through.
export async function smoke({gpu,site,root}:SiteRuntime,chimneys:readonly (readonly number[])[]) {
  const position:number[]=[],uv:number[]=[],puff:number[]=[],index:number[]=[], rng=random(site.id+' smoke'), n=20
  for(const [x,y,z] of chimneys) {
    const seed=rng()
    for(let i=0;i<n;i++) {
      const first=position.length/3
      for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) { position.push(x,y,z); uv.push(a,b); puff.push((i+seed)/n,rng()*0+seed) }
      index.push(first,first+1,first+2,first,first+2,first+3)
    }
  }
  const g=new BufferGeometry().setIndex(index)
  g.setAttribute('position',new Float32BufferAttribute(position,3))
  g.setAttribute('normal',new Float32BufferAttribute(position.map((_,i)=>i%3===1?1:0),3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setAttribute('puff',new Float32BufferAttribute(puff,2))
  const mesh=new Mesh(g,new MeshBasicMaterial())
  mesh.name='smoke'
  mesh.frustumCulled=false
  root.add(mesh)
  await gpu.mesh(mesh,{site,factory:()=>({
    side:DoubleSide, discard:'in float vAge,vSeed; bool clipped(){return false;}',
    vertex:`
      in vec2 puff;
      uniform float uTime;
      out float vAge,vSeed;
      void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
        vAge=fract(uTime/330.+puff.x);
        vSeed=puff.y*17.+floor(uTime/330.+puff.x)*3.7+puff.x*9.;
        vec3 right=vec3(modelViewMatrix[0].x,modelViewMatrix[1].x,modelViewMatrix[2].x);
        vec3 up=vec3(modelViewMatrix[0].y,modelViewMatrix[1].y,modelViewMatrix[2].y);
        float size=.30+1.9*vAge;
        p+=vec3(1.6*vAge*vAge+.3*sin(vSeed+vAge*5.),.2+7.*vAge-1.5*vAge*vAge,.9*vAge*vAge+.3*cos(vSeed*1.3+vAge*4.));
        p+=(right*uv.x+up*uv.y)*size;
      }`,
    alpha:'smokeAlpha()',
    surface:`
      uniform vec3 uAmbient,uDirect,uHorizon;
      uniform highp sampler2D uNoise;
      float smokeAlpha() {
        float r=length(vUv), wisp=texture(uNoise,(vUv*1.7+vSeed*7.)/128.).r;
        return smoothstep(1.,.0,r+.55*(wisp-.5))*smoothstep(0.,.1,vAge)*(1.-vAge)*.19*smoothstep(420.,240.,length(vView));
      }
      vec3 surface() { return uAmbient*.62+uDirect*.55+uHorizon*.12; }`,
  })})
  return ()=>{
    mesh.removeFromParent()
    mesh.material.dispose()
    g.dispose()
  }
}
