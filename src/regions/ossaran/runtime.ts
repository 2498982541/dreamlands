import { live,shade } from '../_kit-west/live.ts'
import { plain } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'

export const attach=live([{kind:'yak',action:'stand',path:[[6,0,2]],yaw:-1.4},
  {kind:'camel-driver',action:'stand',path:[[4.2,0,1.2]],yaw:1.29}],
rt=>shade(rt,'gust',ctx=>({...plain(ctx),
  vertex:'out vec2 pasture; void deform(inout vec3 p,inout vec3 n,inout vec3 t){pasture=p.xz;}',
  // Only the wind is drawn here, as light and shade on the grass that grows. Rings run out from
  // the post, and from high above the laid blades show a face.
  surface:realmGLSL+`
    uniform float uTime;
    in vec2 pasture;
    float opacity;
    // Blades combed one way, in three widths that never fall on one lattice.
    float blades(vec2 p,vec2 way) {
      vec2 q=vec2(dot(p,way),dot(p,vec2(-way.y,way.x)));
      q+=1.7*vec2(fleck(p*.21),fleck(p.yx*.19+7.));
      return .42*fleck(q*vec2(.31,1.3))+.34*fleck(mat2(.88,.47,-.47,.88)*q*vec2(.8,2.9)+31.)+.24*fleck(mat2(.75,-.66,.66,.75)*q*vec2(1.9,6.1)+11.);
    }
    vec3 surface(){
      float r=length(pasture);
      vec2 out2=pasture/max(r,1.), side=vec2(-out2.y,out2.x);
      float broad=fleck(pasture*.043+3.), mid=fleck(mat2(.8,.6,-.6,.8)*pasture*.11);
      float worn=1.-smoothstep(48.,112.,r+46.*(broad-.5)+22.*(mid-.5));
      float ring=.5+.5*sin(r*.37+3.1*broad+1.6*mid-uTime*.052);
      vec2 p=pasture/60.;
      p+=.05*(vec2(mid,broad)-.5)+.013*sin(21.*p.yx);
      vec2 q=vec2(abs(p.x),p.y);
      vec2 lid=(q-vec2(.31,-.18))*vec2(1.,2.7);
      float eyes=1.-smoothstep(.046,.15,abs(lid.y+.138-2.3*lid.x*lid.x)+max(0.,abs(lid.x)-.15));
      float cheek=1.-smoothstep(.0,.075,abs(length(q*vec2(1.19,.98))-.96));
      float brow=1.-smoothstep(.016,.08,abs(q.y+.48-.33*q.x)+max(0.,q.x-.56));
      float nose=1.-smoothstep(.016,.075,abs(q.x-.08-.13*q.y)+max(0.,abs(q.y)-.22));
      float lip=1.-smoothstep(.022,.1,abs(q.y-.49+.24*q.x)+max(0.,q.x-.24));
      float mask=max(max(max(eyes,.8*cheek),max(brow,nose)),lip);
      float gust=.5+.5*cos(uTime*.0109083+.73*p.y);
      mask*=smoothstep(.55,.95,gust)*smoothstep(27.,82.,dot(-vView,viewMatrix[1].xyz));
      float laid=blades(pasture,normalize(mix(side,vec2(.8,.6),.6*mask+.2)));
      float crest=smoothstep(.45,.95,ring)*(1.-mask);
      // Straw where the undersides of the blades turn up, deep olive in the troughs.
      vec3 c=mix(vec3(.105,.115,.030),vec3(.50,.40,.125),clamp(crest*.75+1.5*(laid-.42)-.75*mask,0.,1.));
      opacity=worn*clamp(.10+.42*crest*smoothstep(.36,.6,laid)+.62*mask*smoothstep(.28,.56,laid+.12),0.,.72);
      return impasto(normalize(vNormal),normalize(vFlow),pasture,1.,c,1.);
    }`,
  alpha:'opacity',
})))
