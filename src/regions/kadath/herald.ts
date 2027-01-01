import { fine } from './scale.ts'
import { elbow, shoulder, throat } from './plan.ts'

const v=(p:readonly number[])=>`vec3(${p.map(x=>x.toFixed(4)).join()})`

// The shares in the colour say how far a point goes with the right arm, its forearm and
// the head. pose: yaw and pitch of the head, the gesture, the breath. gait: metres
// walked, how much he walks, seconds.
export const person=`
uniform vec3 gait;
uniform vec4 pose;
mat3 about(vec3 a,float t) {
  float c=cos(t), s=sin(t), k=1.-c;
  return mat3(c+k*a.x*a.x,k*a.x*a.y+s*a.z,k*a.x*a.z-s*a.y,k*a.x*a.y-s*a.z,c+k*a.y*a.y,k*a.y*a.z+s*a.x,k*a.x*a.z+s*a.y,k*a.y*a.z-s*a.x,c+k*a.z*a.z);
}
void turn(inout vec3 p,inout vec3 n,inout vec3 t,vec3 at,mat3 m) { p=at+m*(p-at); n=m*n; t=m*t; }
void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
  vec3 share=vColour;
  vColour=vec3(1.);
  p*=${(1/fine).toFixed(4)};
  float rest=p.y, wide=p.x;
  if(share.r>0.) {
    vec3 lower=normalize(${v(elbow)}-vec3(-.330,1.300,.055));
    turn(p,n,t,${v(elbow)},about(lower,1.05*pose.z*share.g));
    turn(p,n,t,${v(elbow)},about(vec3(0.,0.,1.),-.10*pose.z*share.g));
    turn(p,n,t,${v(shoulder)},about(vec3(0.,1.,0.),-.52*pose.z*share.r)*about(vec3(0.,0.,1.),-1.34*pose.z*share.r));
    // The sleeve hangs on while the arm goes up.
    if(vInk==2) p.y-=.10*pose.z*share.r*(1.-share.r)*4.*.5;
  }
  if(share.b>0.) turn(p,n,t,${v(throat)},about(vec3(0.,1.,0.),pose.x*share.b)*about(vec3(1.,0.,0.),pose.y*share.b));
  // Breath lifts the breast and, by a hair, all that hangs on it.
  float chest=exp(-pow((rest-1.93)/.17,2.));
  p.z+=.0075*pose.w*chest*smoothstep(-.03,.08,p.z);
  p.y+=.0045*pose.w*smoothstep(1.62,2.05,rest);
  // Bare feet go in turn, one resting while the other swings.
  float cycle=gait.x*.625, low=1.-smoothstep(.10,1.45,rest);
  float side=smoothstep(-.09,.09,wide);
  float left=fract(cycle), right=fract(cycle+.5);
  vec2 a=left<.5 ? vec2(.4-1.6*left,0.) : vec2(-.4+1.6*(left-.5),sin((left-.5)*6.2832));
  vec2 b=right<.5 ? vec2(.4-1.6*right,0.) : vec2(-.4+1.6*(right-.5),sin((right-.5)*6.2832));
  vec2 foot=mix(b,a,side)*gait.y;
  if(vInk==0) { if(rest<.36) p+=vec3(0.,.085*foot.y,foot.x*.92); }
  else if(vInk==2 || vInk==6) {
    float front=smoothstep(-.10,.16,p.z);
    // The knee drives the linen before it. What hangs behind only trails.
    p.z+=low*(front*(.80*foot.x+.10*gait.y)-(1.-front)*(.10*gait.y+.10*max(0.,-foot.x)));
    p.x+=low*.030*gait.y*sin(gait.x*3.93+rest*3.);
    p+=low*(1.-gait.y)*vec3(.0045*sin(gait.z*.83+rest*4.),0.,.0045*sin(gait.z*.61+wide*6.));
  }
  p*=${fine.toFixed(1)};
}`

// Ink by ink: skin, gold, linen, the glow, the eyes, the collar, the sash.
// The curves of eye, brow and mouth are those of sculpt/face.py, in heads.
export const robes=`
uniform vec3 gait;
uniform vec4 gaze;
float arc(float t) { return max(0.,sin(3.14159*t)); }
vec3 lids(float x) {
  float t=clamp((x-.064)/.174,0.,1.), y=.478+.032*t;
  return vec3(t,y+.0200*pow(arc(pow(t,.80)),.85),y-.0225*pow(arc(pow(t,1.18)),.90));
}
float stripe(float x,float w) { float f=fwidth(x); return smoothstep(w+f,w-f,abs(x)); }
vec3 skin(vec3 n,vec3 p,vec3 up,vec3 light) {
  vec3 tint=vec3(.112,.050,.026);
  float gloss=.30, kohl=0.;
  if(vChart.x<40. && vChart.y<${(1.2*fine).toFixed(1)} && vChart.x>-40.) {
    vec2 q=vec2(abs(vChart.x),vChart.y)*${(1/fine).toFixed(4)};
    q.y-=.010*smoothstep(.02,.12,q.x)*step(0.,vChart.x)*exp(-pow((q.y-.205)/.06,2.));
    vec3 l=lids(q.x);
    float f=max(fwidth(q.x),fwidth(q.y));
    float outside=max(max(q.y-l.y,l.z-q.y),max(.064-q.x,q.x-.238));
    // Kohl round the lids, heavier above, drawn out to the temple.
    kohl=smoothstep(.0125+f,.0125-f,outside-.003*step(l.y,q.y));
    float tail=q.y-(.511+.10*(q.x-.236)), length_=smoothstep(.225,.236,q.x)*smoothstep(.345+f,.345-f,q.x);
    kohl=max(kohl,length_*smoothstep(.0085+f,.0085-f,abs(tail)));
    float b=(q.x-.045)/.265, browY=.585+.038*arc(pow(clamp(b,0.,1.),.72))-.004*b;
    float width=.0125*pow(max(0.,1.-abs(2.*b-.75)*.62),.5);
    kohl=max(kohl,step(0.,b)*step(b,1.)*.93*smoothstep(width+f,width-f,abs(q.y-browY)));
    // The upper lid is dusted with malachite and gold.
    float lid=smoothstep(.004,.012,q.y-l.y)*smoothstep(.034,.020,q.y-l.y)*smoothstep(.055,.08,q.x)*smoothstep(.27,.23,q.x);
    tint=mix(tint,vec3(.075,.105,.060),.55*lid);
    gloss+=.4*lid;
    // Lips.
    float s=clamp(q.x/.122,0.,1.);
    float line=.200-.0065*exp(-s*s/.04)+.004*exp(-pow((s-.38)/.22,2.))+.0165*pow(s,3.2);
    float top=line+(.040-.0085*exp(-s*s/.0169))*(1.-pow(s,1.9)), low=line-.056*pow(max(0.,1.-pow(s,2.2)),.8);
    float lips=smoothstep(.004,-.003,max(q.y-top,low-q.y))*step(q.x,.125)*step(.1,q.y);
    tint=mix(tint,vec3(.150,.040,.032),.75*lips);
    tint*=1.-.72*lips*smoothstep(.0075,.0,abs(q.y-line));
    gloss-=.05*lips;
    tint*=1.-.10*smoothstep(.20,.10,abs(q.y-.27))*smoothstep(.10,.22,q.x);
  }
  // Fine pores, and warmer where the light comes round.
  float pore=fleck(vChart*vec2(37.,41.));
  n=normalize(n+.05*(pore-.5));
  vec3 even; float near;
  vec3 fire=firelight(n,n,even,near), wrap=firelight(normalize(n+.55*vec3(0.,0.,1.)),n,even,near);
  vec3 sum=light*1.5+fire;
  vec3 eye=-normalize(vView), r=reflect(-eye,n);
  vec3 shine=pow(firelight(r,n,even,near)*.42,vec3(1.8))*vec3(1.1,1.,.85);
  float rim=pow(1.-max(0.,dot(n,eye)),4.);
  tint=mix(tint,vec3(.0035,.003,.004),kohl);
  vec3 c=1.15*tint*(sum*(.35+.65*vTone)+.30*wrap*vec3(1.,.42,.22)*vTone+.012);
  return c+(shine*gloss*.30*(1.-.7*kohl)+light*.12*rim)*vTone;
}
vec3 eyeball(vec3 n,vec3 light) {
  vec2 q=vChart*${(1/fine).toFixed(4)}, c=vec2(sign(q.x)*.143,.5015);
  // Half lidded, a little amused: the iris never shows its full round.
  vec2 at=c+vec2(gaze.x,-gaze.y)*.075, d=q-at;
  float r=length(d), f=fwidth(r);
  vec3 white=vec3(.33,.31,.275)*(1.-.5*smoothstep(.05,.10,abs(q.x-c.x)));
  float a=atan(d.y,d.x), fibre=fleck(vec2(a*9.,r*90.));
  vec3 iris=mix(vec3(.040,.017,.004),vec3(.125,.062,.012),smoothstep(.012,.032,r)*fibre+.25*fibre);
  iris*=1.-.85*smoothstep(.034,.0425,r);
  vec3 tint=mix(iris,white,smoothstep(.0435-f,.0435+f,r));
  tint=mix(vec3(.002),tint,smoothstep(.0150-f,.0150+f,r));
  vec3 even; float near;
  vec3 fire=firelight(n,n,even,near);
  float open=.35+.65*vTone;
  // The spark lies still while the eye turns.
  vec2 s=q-c-vec2(-.012,.012);
  float spark=smoothstep(.0075+f,.0075-f,length(s*vec2(1.,1.2)))+.35*smoothstep(.004+f,.004-f,length(s-vec2(.026,-.018)));
  float glimmer=smoothstep(.034,.018,r)*smoothstep(.0135,.018,r);
  return tint*(fire+light*1.5)*open+(even+.25)*spark*.55+vec3(.30,.16,.02)*glimmer*(.10+.05*sin(gait.z*.9));
}
vec3 metal(vec3 n,vec3 colour,vec3 light,float rough) {
  vec3 eye=-normalize(vView), r=reflect(-eye,n), even; float near;
  vec3 fire=firelight(n,n,even,near), gleam=firelight(normalize(r+rough*n),n,even,near);
  vec3 R=r*mat3(viewMatrix);
  // Dark hall and pale window, as they stand in polished gold.
  float room=.10+.35*smoothstep(-.2,.9,R.y)*fleck(R.xz*3.+R.y*2.)+.5*pow(max(0.,dot(R,normalize(vec3(-.17,.93,.30)))),16.);
  return colour*(fire*.42+gleam*gleam*.34+gleam*.30+light*2.2*room+.02*room)*(.25+.75*vTone);
}
vec3 linen(vec3 n,vec3 p,vec3 light,float thick) {
  vec3 t=normalize(vFlow), eye=-normalize(vView);
  // Pressed pleats, a finger wide and lying one way.
  float u=vChart.x*${(1/fine).toFixed(4)}/.0135, f=fwidth(u), seen=1.-smoothstep(.22,.62,f);
  float k=fract(u), fold=(k-.5)+.32*sin(k*6.2832);
  float slit=smoothstep(.16,.0,min(k,1.-k))*seen;
  n=normalize(n+t*(.55*fold*seen)*(1.-thick));
  float weave=fleck(vChart*vec2(150.,150.));
  vec3 even; float near;
  vec3 fire=firelight(n,n,even,near), through=firelight(-n,-n,even,near);
  // His own light bleaches the red of the torches out of the linen.
  fire=mix(fire,vec3(grey(fire))*vec3(1.05,1.,.96),.62)*.72;
  float facing=max(0.,dot(n,eye)), turned=pow(1.-facing,1.25);
  // The colours of no earthly spectrum wake only where the cloth turns to the light.
  float phase=1.45*facing+.42*p.y+.23*dot(n,t)+.05*fold*seen+.030*sin(gait.z*.5+p.y*2.);
  vec3 prism=.5+.5*cos(6.28318*(phase+vec3(0.,.36,.70)));
  prism=max(vec3(0.),mix(vec3(dot(prism,vec3(.33))),prism,1.25));
  vec3 r=reflect(-eye,n), sheen=firelight(r,n,even,near);
  float lit=clamp(dot(fire,vec3(.33)),0.,1.6), wake=clamp(1.35*turned+.65*smoothstep(.15,.9,dot(sheen,vec3(.33)))-.06,0.,1.);
  vec3 base=mix(vec3(.50,.49,.50),vec3(.070,.045,.190),thick)*(.92+.16*weave);
  vec3 cloth=mix(base,base*.22+prism*vec3(.70,.58,.78),wake);
  float open=(.22+.78*vTone*vTone)*(1.-.50*slit);
  vec3 c=cloth*(fire+light*1.7+.012)*open+base*through*.16*vTone;
  return c+prism*(sheen*.17*wake+.030*turned*(lit+.12))*open;
}
vec3 collar(vec3 n,vec3 p,vec3 light) {
  vec2 q=vec2(vChart.x*${(1/fine).toFixed(4)},-vChart.y*${(1/fine).toFixed(4)});
  float row=floor(q.y/.0302), v=fract(q.y/.0302);
  float count=mix(74.,150.,clamp(q.y/.212,0.,1.)), last=step(6.,row);
  count=floor((60.+13.*row));
  float x=q.x*count+.5*mod(row,2.), id=floor(x), u=fract(x)-.5;
  float f=max(fwidth(x),1.e-4), g=max(fwidth(q.y/.0302),1.e-4);
  float fineness=1.-smoothstep(.35,.9,f);
  // Tubular plates between gold wires, the last row are drops.
  float round_=last>0. ? sqrt(max(0.,.25-u*u))*1.9 : .92;
  float gapX=smoothstep(.44-f,.44+f,abs(u)), gapY=max(smoothstep(.10+g,.10-g,v),smoothstep(round_-g,round_+g,v));
  float wire=smoothstep(.10+g,.10-g,v);
  vec3 t=normalize(vFlow);
  n=normalize(n+t*u*1.35*fineness*(1.-wire));
  float kind=mod(row,4.);
  vec3 stone=kind==0. ? vec3(.030,.050,.250) : kind==1. ? vec3(.055,.270,.245) : kind==2. ? vec3(.300,.052,.022) : vec3(.62,.36,.10);
  stone*=.8+.4*fract(sin(id*12.9+row*7.)*437.5);
  vec3 even; float near;
  vec3 eye=-normalize(vView), r=reflect(-eye,n), fire=firelight(n,n,even,near), gleam=firelight(r,n,even,near);
  vec3 glaze=stone*(fire+light*1.8+.01)+gleam*gleam*.10+light*.10;
  vec3 gold=metal(n,vec3(.95,.60,.20),light,.25);
  if(kind==3.) glaze=gold;
  vec3 c=mix(glaze,gold,wire);
  float gap=max(gapX*fineness,gapY*(1.-wire));
  return c*(1.-.86*gap)*(.3+.7*vTone);
}
vec3 dressed(vec3 n,vec3 p,vec3 up,vec3 light) {
  settle();
  vec3 c;
  if(vInk==0) c=skin(n,p,up,light);
  else if(vInk==1) c=metal(n,vec3(1.,.62,.19),light,.18)+vec3(.16,.080,.013)*(.35+.65*vTone);
  else if(vInk==3) {
    // Inherent light, deeper at the heart than on the rim.
    float side=max(0.,dot(n,-normalize(vView)));
    c=vec3(1.22,.74,.235)*(.42+.62*pow(side,1.4))*(.55+.45*vTone)*(.95+.05*sin(gait.z*1.3))+metal(n,vec3(1.,.62,.2),light,.3)*.4;
  }
  else if(vInk==4) c=eyeball(n,light);
  else if(vInk==5) c=collar(n,p,light);
  else c=linen(n,p,light,vInk==6 ? .75 : 0.);
  return eased(c);
}`
