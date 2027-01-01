import { materials } from '../../render/material-layout.ts'
import { port, terraces } from './plan.ts'

const levels=[...new Set(Object.values(terraces).flat().map(t=>t[4]))]
// Axes of the paved ways [x0,z0, x1,z1, half width, floor]. All run square to the port.
const ways=[
  [-112,-6,112,-6,2.2,5],[-112,-6,-112,66,1.8,5],[112,-6,112,66,1.8,5],
  [-380,-86,-105,-86,2.6,23],[-105,-74,190,-74,1.7,23],[0,-76,0,-46,3.4,23],[60,-74,60,-46,2.6,23],
  [110,-82,175,-82,1.7,23],[-100,-90.5,-46,-90.5,1.5,23],[-174,-242.5,184,-242.5,2.1,44],[-59,-321,-59,-291,2.4,65],
]
// Rosettes [x, z, radius, floor] under the fountains, the gate and the stair heads.
const roses=[[-24,-59,9,23],[25,-59,9,23],[0,-181,8,23],[60,-66,7,23],[-88,-243,8,44],[32,-243,8,44],[124,-243,8,44],
  [-65,-300,7,65],[0,-6,7,5],[-150,-85,7,23],[141,-82,7,23]]
const numbers=(row:number[])=>row.map(n=>n.toFixed(2)).join()
// Every way and every rosette covers what lies under it. Look for the last one at this
// place and lay only that. Written out one after the other they took the compiler of the
// driver twenty seconds.
const plan=`
    int street=-1, bloom=-1;
    for(int i=0;i<${ways.length};i++) {
      vec4 w=wayAt[i];
      float half_=wayOf[i].x;
      bool east=w.y==w.w;
      float along=east?q.x:q.y, side=east?q.y-w.y:q.x-w.x;
      vec2 ends=east?w.xz:w.yw;
      if(abs(p.y-wayOf[i].y)<.2 && along>=ends.x-half_ && along<=ends.y+half_ && abs(side)<=half_+1.05) street=i;
    }
    for(int i=0;i<${roses.length};i++) if(abs(p.y-roseAt[i].w)<.2 && distance(q,roseAt[i].xy)<=roseAt[i].z+.3) bloom=i;
    if(bloom>=0) rose(c,q,px,roseAt[bloom].xyz);
    else if(street>=0) way(c,q,px,wayAt[street],wayOf[street].x,quay);`
const {origin:[ox,,oz],yaw}=port

// Coloured stone laid by formula. The floors stay a few large faces, and the
// joints fade before they could shimmer.
export const paving=`
  uniform vec3 uWorldEye;
  const vec4 wayAt[${ways.length}]=vec4[](${ways.map(w=>`vec4(${numbers(w.slice(0,4))})`)}), roseAt[${roses.length}]=vec4[](${roses.map(r=>`vec4(${numbers(r)})`)});
  const vec2 wayOf[${ways.length}]=vec2[](${ways.map(w=>`vec2(${numbers(w.slice(4))})`)});
  const vec3 cream=vec3(.80,.66,.47), rosy=vec3(.72,.43,.33), lilac=vec3(.48,.45,.66),
    teal=vec3(.03,.33,.39), gold=vec3(.86,.47,.075), deep=vec3(.075,.13,.32),
    night=vec3(.062,.056,.115), dusk=vec3(.165,.125,.19);
  // Width w of a line at distance d, spread over one pixel.
  float line(float d,float w,float px) { return clamp((w-abs(d))/px+.5,0.,1.)*min(1.,2.*w/px); }
  vec3 slabs(vec2 p,vec2 size,vec3 a,vec3 b,float px) {
    vec2 k=p/size;
    k.x+=.5*mod(floor(k.y),2.);
    float r=pigment(floor(k)+vec2(17.,43.)).x;
    vec2 edge=(abs(fract(k)-.5)-.5)*size;
    block=41.*pigment(floor(k)+vec2(17.,43.)).yz;
    float rag=.030*fleck(p*4.3)+.014*fleck(p*13.);
    float joint=max(line(edge.x,.016+rag,px),line(edge.y,.016+rag,px));
    vec3 c=mix(a,b,smoothstep(.25,1.,r))*(.86+.24*fract(r*7.));
    return mix(c,mix(vec3(.17,.12,.12),vec3(.10,.115,.03),smoothstep(.45,.6,fleck(p*.7))),.85*joint);
  }
  // Great slabs of onyx, never worn or broken. Veins run on from slab to slab.
  vec3 onyx(vec2 p,vec2 size,float px) {
    vec2 k=p/size;
    k.x+=.5*mod(floor(k.y),2.);
    float r=pigment(floor(k)+vec2(17.,43.)).x;
    block=41.*pigment(floor(k)+vec2(17.,43.)).yz;
    vec2 edge=(abs(fract(k)-.5)-.5)*size, q=mat2(.83,.56,-.56,.83)*p;
    float warp=1.9*fleck(q*.43)+.55*fleck(q*1.7);
    float vein=line(fract(q.x*.21+warp)-.5,.013,px*.5), thread=line(fract(q.x*.57-warp*1.3)-.5,.012,px*.8);
    float cloud=fleck(q*vec2(.5,1.4)+warp);
    vec3 c=mix(night,dusk,.7*r+.3*cloud);
    c=mix(c,vec3(.17,.23,.40),.35*thread);
    c=mix(c,vec3(.72,.63,.50),vein*(.25+.25*r));
    float rag=.024*fleck(p*4.3)+.010*fleck(p*13.);
    return mix(c,vec3(.022,.018,.032),.8*max(line(edge.x,.014+rag,px),line(edge.y,.014+rag,px)));
  }
  vec3 bed(vec2 p,float half_,float px,bool quay) {
    return quay ? slabs(p,vec2(1.5,half_*.5),vec3(.84,.70,.50),vec3(.76,.58,.44),px) : onyx(p,vec2(2.4,half_),px);
  }
  void way(inout vec3 c,vec2 q,float px,vec4 w,float half_,bool quay) {
      bool east=w.y==w.w;
      float along=east?q.x:q.y, side=east?q.y-w.y:q.x-w.x;
      if(abs(side)<half_) {
        c=bed(vec2(along,side),half_,px,quay);
        float t=(fract(along/4.8)-.5)*4.8, d=abs(t)*.62+abs(side);
        c=mix(c,deep,clamp((half_*.42-d)/px,0.,1.));
        c=mix(c,gold,line(d-half_*.42,.07,px));
        c=mix(c,rosy*.8,clamp((half_*.2-d)/px,0.,1.));
      }
      // A runnel of living water between two gold fillets.
      float r=abs(side)-half_-.42;
      if(abs(r)<.63) {
        float t=along;
        vec3 water=mix(vec3(.02,.27,.36),vec3(.35,.83,.89),smoothstep(.45,.9,fleck(vec2(t*1.3,side*9.))));
        c=mix(vec3(.80,.72,.62),water,clamp((.3-abs(r))/px,0.,1.));
        c=mix(c,gold,line(abs(r)-.36,.06,px));
      }
  }
  void rose(inout vec3 c,vec2 q,float px,vec3 at) {
      vec2 v=q-at.xy;
      float d=length(v), R=at.z;
      float a=atan(v.y,v.x), petal=abs(fract(a*16./6.2831853)-.5);
      float grain=.88+.24*pigment(floor(vec2(d*1.1,a*5.1))+vec2(71.)).y;
      c=(d<R*.62 ? mix(teal*1.5,cream,step(petal*2.,.93*(1.-d/(R*.62))+.12)) :
        d<R*.86 ? mix(rosy,cream*1.05,step(.25,petal)) : lilac)*grain;
      for(int j=0;j<3;j++) c=mix(c,gold,line(d-R*(j==0?.62:j==1?.86:1.),.09,px));
  }
  vec3 inlay(vec3 p,float px) {
    vec2 q=p.xz;
    bool quay=p.y<8.;
    vec3 c=quay ? slabs(q,vec2(1.7,.95),vec3(.70,.55,.38),vec3(.52,.46,.50),px) : onyx(q,vec2(2.,1.2),px);
    // Courts of twelve metres, framed in blue with a star where frames meet.
    vec2 court=(abs(fract(q/12.)-.5)-.5)*12.;
    float frame=max(line(court.x,.42,px),line(court.y,.42,px));
    if(frame>0.) c=mix(c,quay ? slabs(q,vec2(.84),lilac,teal*1.7,px) : slabs(q,vec2(.84),teal*.5,deep*1.2,px),frame*(quay ? .55 : .9));
    if(!quay) c=mix(c,gold,max(line(abs(court.x)-.42,.05,px),line(abs(court.y)-.42,.05,px)));
    float star=abs(court.x)+abs(court.y);
    c=mix(c,gold,line(star-.9,.12,px));
    c=mix(c,teal,clamp((.72-star)/px,0.,1.));
    ${plan}
    return c;
  }
  vec3 surface() {
    vec3 n=normalize(vNormal), world=vView*mat3(viewMatrix), N=n*mat3(viewMatrix), c=vColour*uInks[vInk];
    vec2 q=uWorldEye.xz+world.xz-vec2(${ox.toFixed(4)},${oz.toFixed(4)});
    const float C=${Math.cos(yaw).toFixed(8)}, S=${Math.sin(yaw).toFixed(8)};
    vec3 p=vec3(C*q.x-S*q.y,uWorldEye.y+world.y,S*q.x+C*q.y);
    float r=length(vView);
    // A runner of glazed tiles up the middle of the great flights.
    float flight=min(min(abs(p.x),abs(p.x-60.)),min(abs(p.x+59.),abs(p.x-139.)));
    bool step_=N.y>.9 || vColour.b>vColour.r*1.2;
    if(N.y>.9) {
      float px=r*.0011/max(.06,abs(dot(n,normalize(vView))));
      bool floor_=${levels.map(y=>`abs(p.y-${y.toFixed(1)})<.07`).join('||')};
      vec3 far=p.y<8. ? cream*.92 : vec3(.085,.115,.21);
      if(floor_) c=r>420. ? far : mix(inlay(p,px),far,smoothstep(150.,420.,r));
      else c=mix(c,cream*1.12,.35);
      if(!floor_ && flight<2.6) step_=true;
      else step_=false;
    } else if(r<380. && abs(N.y)<.1 && vColour.g>.6) {
      // Ashlar on the flanks of stairs and terraces, with a painted dado.
      float u=abs(N.x*C-N.z*S)>.7 ? p.z : p.x, px=r*.0011/max(.08,abs(dot(n,normalize(vView))));
      vec3 wall=slabs(vec2(u,p.y),vec2(1.6,.74),vec3(.90,.82,.71),vec3(.78,.67,.65),px);
      float h=mod(p.y-.4,9.);
      wall=mix(wall,teal*1.5,line(h-2.2,.2,px));
      wall=mix(wall,gold,line(abs(h-2.2)-.27,.055,px));
      c=mix(wall,c,smoothstep(130.,380.,r));
    }
    if(N.y>.9 && r<34.) {
      // Petals the wind has swept off the balconies, in drifts and along the joints.
      vec2 s=p.xz/.31, k=floor(s);
      vec3 h=pigment(mod(k,1024.)+91.);
      vec2 d=fract(s)-.5-.6*(h.xy-.5);
      d=mat2(cos(h.z*6.),-sin(h.z*6.),sin(h.z*6.),cos(h.z*6.))*d;
      float drift=smoothstep(.52,.74,fleck(p.xz*.23+5.));
      float petal=step(h.z,.05+.5*drift)*smoothstep(.12,.09,length(d*vec2(1.,1.7)))*(1.-smoothstep(12.,34.,r));
      c=mix(c,mix(vec3(.55,.03,.06),vec3(.80,.22,.26),h.x),petal);
    }
    if(step_ && flight<2.6) {
      float band=r*.0011, tile=pigment(floor(vec2(p.x*2.2,p.y*3.33+.01))+vec2(9.)).x;
      vec3 silk=mix(deep*1.5,teal*1.25,step(.5,fract(p.y/2.4)))*(.8+.45*tile);
      silk=mix(silk,rosy,step(flight,.55)*step(.5,fract(p.y/1.2)));
      silk=mix(silk,gold,line(flight-1.9,.11,band));
      c=mix(c,mix(silk,cream,smoothstep(2.05,2.1,flight)),N.y>.9 ? 1. : .8);
    }
    settle();
    bool even=${levels.map(y=>`abs(p.y-${y.toFixed(1)})<.07`).join('||')};
    breadth=N.y>.9 && even ? 1.9 : 1.;
    if(!even && r<160. && (N.y>.9 || vColour.b>vColour.r*1.2)) {
      // Each step is a row of stones, light on the tread and dark below its edge.
      float rung=floor(p.y/.3+.5), along=p.x/1.45+.5*mod(rung,2.)+pigment(vec2(rung,5.)).x;
      vec3 of=pigment(vec2(floor(along),rung));
      block=41.*of.xy;
      float gap=(1.-smoothstep(.008,.02+r*.0012,(.5-abs(fract(along)-.5))*1.45))*(1.-smoothstep(25.,90.,r));
      c*=(.84+.32*of.z)*(1.-.5*gap)*(N.y>.9 ? 1. : .60);
    }
    vec2 chart=N.y>.9 ? p.xz : vec2(abs(N.x*C-N.z*S)>.7 ? p.z : p.x,p.y);
    // The inlay is drawn, the grain and relief under it are dressed stone.
    return aired(wrought(n,normalize(vFlow),chart,mix(1.,vTone,.6),c,${materials.trim.layer},1.,.92));
  }`
