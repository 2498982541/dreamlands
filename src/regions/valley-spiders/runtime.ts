import { DoubleSide, Vector3 } from 'three'
import type { Attach } from '../../core/site.ts'
import type { Description } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { ceiling, models, print } from '../leng/print.ts'

// Never finer than two pixels. With distance the spiral loses thread after thread before they
// could run together, and what is left grows dimmer instead of thinner.
const silk=(fine:boolean):Description=>({side:DoubleSide,discard:'in float gone; bool clipped(){return gone>.5;}',
  vertex:`uniform vec2 uResolution;
    out float gone,thin;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t){
      float r=uv.x, d=length((modelViewMatrix*vec4(p,1.)).xyz);
      float least=2.2*d/(projectionMatrix[1][1]*uResolution.y);
      gone=${fine?'step(20.+34.*vTone,d)':'0.'};
      thin=clamp(r/least,.22,1.);
      p+=n*max(0.,least-r);
    }`,
  surface:realmGLSL+`
    in float thin;
    vec3 surface(){
      vec3 n=normalize(vNormal), L=mat3(viewMatrix)*normalize(vec3(-.35,.8,.45));
      vec3 along=normalize(vFlow), eye=normalize(vView);
      // A thread shines where it lies across the light.
      float sheen=pow(1.-abs(dot(along,normalize(L-eye))),2.);
      float s=vChart.x, dust=fleck(vec2(s*1.7,vTone*91.));
      // Dew has gathered in beads, thickest where the thread sags.
      float px=max(fwidth(s),.0001), bead=fract(s*7.+vTone*13.)-.5;
      float drop=(1.-smoothstep(.10,.22,abs(bead)))*step(.55,pigment(vec2(floor(s*7.+vTone*13.),vTone*255.)).x)*(1.-smoothstep(.03,.07,px));
      vec3 c=mix(vec3(.085,.09,.10),vec3(.46,.49,.52),.30*dust+.24*max(0.,dot(n,L))+.62*sheen);
      return aired(c*mix(.42,1.,thin)+vec3(.62,.70,.78)*drop*thin*(.35+.65*sheen));
    }`})

export const attach:Attach=async rt=>{
  const time={value:0},factory=print(time)
  const [{parts,remove},sky]=await Promise.all([models(rt,ctx=>{
    const mat=factory(ctx)
    if(ctx.object.name==='spinner') mat.vertex=`uniform float time;
      void deform(inout vec3 p,inout vec3 n,inout vec3 t){
        vec3 d=p-vec3(-6.25,3.82,-7.77);
        p+=d*(.027*sin(time*1.067)*(1.-smoothstep(2.52,3.74,length(d))));
      }`
    if(ctx.object.name.startsWith('webbing')) return silk(ctx.object.name.endsWith('fine'))
    return mat
  }),ceiling(rt)])
  const base=new Vector3(...rt.site.origin),eye=new Vector3()
  const view=rt.site.views[Number(new URLSearchParams(location.search).get('view'))]
  const off=rt.events.on('tick',({seconds})=>{
    const app=window.dreamlands
    if(app) eye.copy(app.eye).sub(base)
    else eye.set(...view.eye)
    time.value+=seconds
    sky.set(eye)
    const d=eye.length()
    parts.spinner.visible=d<163
    parts.far.visible=d>206
    parts.cleft.visible=d<=206
    parts.apron.visible=d<172
    parts.webbing.visible=d<149
    parts['webbing-fine'].visible=d<104
    rt.root.getObjectByName('scree')!.visible=d<92
  })
  return ()=>{off();sky.dispose();remove()}
}
