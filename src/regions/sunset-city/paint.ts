import { DoubleSide } from 'three'
import type { Description, MaterialContext } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'

// The colours of this evening, from the rim of the world to the zenith.
export const eveningGLSL=`
vec3 dusk(vec3 ray) {
  float h=max(0.,ray.y), s=max(0.,dot(ray,uSolar));
  vec3 c=mix(vec3(1.02,.50,.24),vec3(.50,.20,.26),smoothstep(0.,.32,h));
  c=mix(c,vec3(.17,.10,.24),smoothstep(.2,.9,h));
  return c+vec3(1.5,.72,.2)*pow(s,14.)+vec3(3.,1.6,.6)*pow(s,240.);
}`

// Windows are the one thing here that burns. Ink numbers from houses.ts and marble.ts.
export function evening(ctx:MaterialContext,base:Description):Description {
  const name=ctx.object.name, house=/^(house|hill)-|^home$/.test(name), state=name==='state-house'
  const stone=/^(palace|temple|tholos|campanile|fountain|arcade|urn|garland)/.test(name)
  if(name.startsWith('tree-')) return leafy(ctx,base)
  // The great stair is swept. Nothing grows between its steps.
  const swept=/^(slip-|stair-|rail|post-)/.test(name)
  if(!house&&!stone&&!state) return {...base,surface:realmGLSL+`
    vec3 surface(){ ${swept?'mossy=0.;':''} return impasto(normalize(vNormal),normalize(vFlow),vChart,vTone,vColour*uInks[vInk],1.); }`}
  return {...base,surface:`${realmGLSL}
    ${eveningGLSL}
    uniform float uTime;
    vec3 pane() {
      vec3 n=normalize(vNormal);
      // The builder gave every window a number of its own in its red.
      vec3 seed=pigment(floor(vColour.rr*vec2(977.,431.))+vec2(17.,5.));
      // Old glass: every light leans its own way.
      vec2 q=vChart*vec2(3.3,2.9);
      vec3 lean=pigment(floor(q)+floor(vColour.r*613.));
      mat3 V=mat3(viewMatrix);
      n=normalize(n+V*(vec3(lean.x-.5,lean.y-.5,lean.z-.5)*.07+.02*sin(vChart.yxy*vec3(11.,7.,9.))));
      vec3 r=reflect(normalize(vView),n)*V;
      r.y=abs(r.y);
      float open=occlusion()*.75+.25;
      float west=smoothstep(.12,.75,dot(n*V,normalize(vec3(uSolar.x,0.,uSolar.z))));
      vec3 c=vec3(.016,.012,.012)+dusk(r)*(.10+.75*pow(1.-abs(dot(n,normalize(vView))),2.5))*open;
      // Seen from anywhere the western windows are aflame.
      float bars=fleck(vec2(r.x*3.,r.y*17.)+seed.xy*3.);
      float flame=west*(.25+.75*sunlit(vView,normalize(vNormal)))*(.15+.6*lean.y+.9*smoothstep(.45,.75,bars));
      c+=mix(vec3(1.35,.36,.07),vec3(2.5,1.15,.34),smoothstep(.5,.8,bars))*flame*mix(.38,1.,smoothstep(20.,110.,length(vView)));
      float lamp=step(.52,seed.x)*(1.-west)*mix(1.,2.4,smoothstep(90.,420.,length(vView)));
      c+=vec3(.62,.24,.055)*lamp*(.5+.7*seed.y)*(.6+.8*fleck(vChart*vec2(3.1,1.7)+seed.xy*9.));
      return aired(c);
    }
    // A slope that meets the last sun squarely glows, tiles and gilding most.
    vec3 blaze(vec3 n,float share) {
      return uDirect*vec3(1.05,.44,.13)*share*pow(max(0.,dot(n,mat3(viewMatrix)*uSun)),1.5)*(.25+.75*sunlit(vView,n))*(1.+smoothstep(150.,800.,length(vView)))*exp(-length(vView)/2600.);
    }
    vec3 surface() {
      vec3 n=normalize(vNormal), t=normalize(vFlow);
      ${house||state?`if(vMatter==6) return pane();
      ${house?`if(vMatter==0) {
        // Paint covers the wood. Only its grain and its laps show through.
        settle();
        int layer=int(uMatter[0]);
        Matter m=matter(layer,vChart);
        float grain=grey(m.colour)/max(.01,grey(meanOf(layer)));
        m.colour=vColour*uInks[vInk]*mix(1.,grain,.32)*mix(.55,1.,vTone);
        return aired(lightUp(m,bumped(m,n,t),n,t,vChart));
      }`:''}`:`
      if(vMatter==4) {
        if(vColour.g>.9) return pane();
        return aired(vColour*(uAmbient*.10+uDirect*.05));
      }
      if(vMatter==5) {
        vec3 p=worldAt();
        mat3 V=mat3(viewMatrix);
        float w=uTime*.02;
        vec2 q=mat2(.8,.6,-.6,.8)*p.xz*4.7+.35*sin(p.zx*2.3+w*5.);
        vec3 m=V*normalize(vec3(.07*(fleck(q+w)-.5)+.05*(fleck(q.yx*2.7-w*2.)-.5)+.02*sin(q.x*2.+w*9.),1.,.07*(fleck(q.yx-w)-.5)+.05*(fleck(q*2.9+w*2.)-.5)+.02*sin(q.y*2.3-w*8.)));
        vec3 r=reflect(normalize(vView),m)*V;
        float f=.06+.94*pow(1.-max(0.,dot(m,-normalize(vView))),4.);
        return aired(mix(vec3(.05,.10,.10),dusk(vec3(r.x,abs(r.y),r.z)),clamp(f+.12,0.,1.)));
      }
      if(vMatter==3) {
        vec3 r=reflect(normalize(vView),n)*mat3(viewMatrix);
        vec3 s=dusk(vec3(r.x,abs(r.y),r.z))*.55+impasto(n,t,vChart,vTone,vec3(.6),1.)*.6;
        return aired(s*(.35+.65*occlusion()));
      }`}
      ${stone?`if(vMatter==6||vMatter==7) {
        // Petals and leaves against the sun are lamps, not shadows.
        float through=pow(max(0.,dot(normalize(vView),mat3(viewMatrix)*uSun)),2.);
        lampLight=uDirect*(.18+.8*through)*sunlit(vView,n)*(.4+.6*occlusion())+uAmbient*.12;
      }`:''}
      return impasto(n,t,vChart,vTone,vColour*uInks[vInk],1.)+blaze(n,${house?'vMatter==2||vMatter==8 ? .85 : .22':'vMatter==2 ? .85 : vMatter==8 ? 1.7 : .34'});
    }`}
}

// Low light goes through a crown. Leaves between the eye and the sun are lit from behind.
export function leafy(ctx:MaterialContext,base:Description,glow=''):Description {
  const small=/blossom|bay/.test(ctx.object.name)?'.075':'.15'
  // A spray is cut into single leaves. Far away one leaf stands for four, so an edge stays ragged.
  return {...base,side:DoubleSide,discard:`bool clipped() {
      if(vMatter!=1) return false;
      float wide=max(length(dFdx(vChart)),length(dFdy(vChart)))/${small};
      vec2 q=vChart/(${small}*exp2(max(0.,ceil(log2(wide*3.2)))))+31.;
      q.x+=.5*mod(floor(q.y),2.);
      vec2 i=floor(q), f=fract(q)-.5;
      float h=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453), a=h*6.283;
      f+=vec2(cos(a*3.),sin(a*5.))*.16;
      f=mat2(cos(a),sin(a),-sin(a),cos(a))*f;
      return length(f*vec2(1.,1.65))>.50+.16*fract(h*7.);
    }`,surface:`${realmGLSL}
    ${glow?'uniform float uAjar;':''}
    vec3 surface() {
      vec3 n=normalize(vNormal), t=normalize(vFlow);
      if(vMatter==1) {
        mat3 V=mat3(viewMatrix);
        vec3 d=normalize(vView), L=V*uSun;
        float through=pow(max(0.,dot(d,L)),3.)*.9+.22*max(0.,-dot(n,L));
        lampLight=uDirect*vec3(1.05,.95,.55)*through*sunlit(vView,n)*(.35+.65*occlusion())+uAmbient*vec3(.30,.26,.16)*occlusion();
      }
      ${glow}
      return impasto(n,t,vChart,vTone,vColour*uInks[vInk],1.);
    }`}
}
// Indoors the window is the only sun. The far corners keep their evening.
export function interior(ctx:MaterialContext,base:Description):Description {
  const [x,y,z]=ctx.site.origin,c=Math.cos(ctx.site.yaw),s=Math.sin(ctx.site.yaw)
  const at=[x+s*-3.9,y+1.5,z+c*-3.9].map(v=>v.toFixed(3))
  // The panes themselves are not there: one looks straight out.
  return {...base,side:DoubleSide,discard:'bool clipped(){ return vMatter==6; }',surface:`${realmGLSL}
    vec3 surface() {
      vec3 n=normalize(vNormal), t=normalize(vFlow);
      if(dot(n,vView)>0.) n=-n;
      mat3 V=mat3(viewMatrix);
      vec3 to=vec3(${at.join(',')})-worldAt();
      float r=length(to), face=.35+.65*max(0.,dot(n*V,to/r));
      lampLight=vec3(1.,.66,.42)*(.95*face/(1.+.13*r*r))*(.3+.7*occlusion());
      if(vMatter==0) {
        // Limewash over old plaster: the cracks are there for whoever looks for them.
        settle();
        int layer=int(uMatter[0]);
        Matter m=matter(layer,vChart);
        m.colour=vColour*mix(1.,grey(m.colour)/max(.01,grey(meanOf(layer))),.24)*.62;
        m.normal=normalize(m.normal*vec3(.45,.45,1.));
        return aired(lightUp(m,bumped(m,n,t),n,t,vChart));
      }
      return impasto(n,t,vChart,vTone*.40,vColour*uInks[vInk],1.);
    }`}
}
