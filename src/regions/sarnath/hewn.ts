import { Group, Matrix4, Vector3 } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { rockGLSL } from '../../render/look.ts'
import { materials } from '../../render/material-layout.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'

// Shows the level of a figure that the distance asks for.
export async function figure(rt:SiteRuntime,name:string,factory:MaterialFactory,middle:Vector3,reach:readonly [number,number],place=new Matrix4()) {
  const forms=await Promise.all(['','-1','-2'].map(end=>rt.use(name+end,factory)))
  const group=new Group().add(...forms), eye=rt.gpu.frame.uWorldEye, from=middle.clone().add(new Vector3(...rt.site.origin))
  group.applyMatrix4(place)
  rt.root.getObjectByName(name)!.add(group)
  let level=0
  const off=rt.events.on('tick',()=>{
    const d=eye.value.distanceTo(from), at=(i:number)=>reach[i]*(level>i ? .93 : 1.05)
    level=d>at(1) ? 2 : d>at(0) ? 1 : 0
    for(const [i,f] of forms.entries()) f.visible=i===level
  })
  return {group,release(){ off(); group.removeFromParent() }}
}

// A carved stone that has stood in water and weather. Red is a polished eye, green the wear,
// blue a crack. still is the height of the old water marks over the origin of the place.
export function hewn({tint,share,still,moss,scale}:{tint:readonly number[];share:number;still:number;moss:number;scale:number}):MaterialFactory {
  const v3=(c:readonly number[])=>`vec3(${c.map(x=>x.toFixed(4)).join()})`, f=(x:number)=>x.toFixed(3)
  return ctx=>({...plain(ctx),
    vertex:`out vec3 body;
      void deform(inout vec3 p,inout vec3 n,inout vec3 t){body=p;}`,
    surface:realmGLSL+rockGLSL+`
      in vec3 body;
      vec3 surface(){
        settle();
        vec3 g=normalize(vNormal), N=g*mat3(viewMatrix), p=body, lean, other;
        px=dFdx(p); py=dFdy(p);
        vec3 w=pow(abs(N),vec3(4.));
        w/=w.x+w.y+w.z;
        int first=w.y>max(w.x,w.z) ? 1 : w.x>w.z ? 0 : 2;
        float most=max(w.x,max(w.y,w.z));
        w=first==0 ? vec3(-1.,w.yz) : first==1 ? vec3(w.x,-1.,w.z) : vec3(w.xy,-1.);
        int second=w.x>max(w.y,w.z) ? 0 : w.y>w.z ? 1 : 2;
        Matter m=laid(${materials.granite.layer},first,p,N,${f(scale)},lean);
        float mixed=smoothstep(.74,.42,most);
        if(mixed>.05) m=two(m,laid(${materials.granite.layer},second,p,N,${f(scale)},other),mixed*.5,lean,other);
        // Where the carving lies open the stone is its own colour, older and duller above.
        float broad=fleck(p.xz*.31+p.y*.17), fine=fleck(vec2(p.x+.8*p.z,p.y)*1.9+broad), grain=fleck(vec2(p.x-.7*p.z,p.y+.3*p.x)*8.3);
        vec3 own=${v3(tint)}*mix(vec3(.72,.80,.86),vec3(1.32,1.22,1.05),smoothstep(.2,.8,.6*broad+.4*fine));
        m.colour=dyed(m.colour,meanOf(${materials.granite.layer}),own,${f(share)});
        // Hands and water have polished the arrises, dirt has stayed in the cuts.
        float eye=smoothstep(.35,.6,vColour.r), open=mix(mix(.30,1.,vTone),1.,eye), cut=max(0.,-vCurvature), arris=max(0.,vCurvature);
        m.colour*=mix(1.,.36,smoothstep(.05,.7,cut))*(1.+.75*smoothstep(.12,.8,arris)*(.5+m.height));
        m.colour*=mix(1.,.12,smoothstep(.25,.85,vColour.b))*mix(.55,1.,open);
        m.cavity*=mix(.35,1.,open)*(1.-.6*smoothstep(.05,.7,cut));
        // Rain has drawn dark threads down the sides.
        float side=1.-abs(N.y);
        vec2 fall=vec2((p.x*N.z-p.z*N.x)/max(.2,length(N.xz)),p.y);
        float thread=fleck(fall*vec2(5.5,.33)+vec2(.5*broad,0.))*.65+fleck(fall*vec2(17.,.8))*.35;
        m.colour*=mix(vec3(1.),vec3(.42,.44,.38),side*smoothstep(.50,.72,thread+.10*(fine-.5)));
        // The lake once stood here, and left a line of lime at each of its rests.
        float h=p.y-${f(still)}+.09*(broad-.5)+.05*(fine-.5);
        float under=smoothstep(.10,-.12,h);
        m.colour=mix(m.colour,m.colour*vec3(.56,.50,.40),.75*under);
        float lime=exp(-pow(h/.028,2.))+.55*exp(-pow((h+.21)/.020,2.))+.35*exp(-pow((h+.36)/.03,2.));
        m.colour=mix(m.colour,vec3(.33,.33,.27),.5*side*lime*smoothstep(.34,.62,grain*.5+fine*.5));
        // Moss lies on the back and in the folds that keep the wet.
        float wants=${f(moss)}*(.62*smoothstep(.15,.85,N.y)+.42*cut+.30*(1.-open)+.16*max(0.,-N.z))+.55*(fine-.5)+.5*(broad-.5)+.25*(grain-.5)-.12*under;
        float green=smoothstep(.62,.80,wants)*(1.-vColour.r);
        if(green>.03) {
          Matter soft=laid(${materials.moss.layer},first,p,N,.75,other);
          vec3 tuft=mix(vec3(.040,.052,.012),vec3(.105,.125,.034),smoothstep(.25,.8,.6*grain+.4*soft.height));
          soft.colour=mix(soft.colour*vec3(.62,.72,.42),tuft,.75);
          soft.rough=.95;
          m=two(m,soft,green,lean,other);
        }
        // Lichen sits in dry crusts above it.
        float crust=smoothstep(.66,.74,.6*fleck(vec2(p.x+p.z,p.y-.4*p.z)*2.6)+.4*grain)*(1.-green)*(1.-under)*(1.-vColour.r)*open;
        m.colour=mix(m.colour,mix(vec3(.23,.245,.18),vec3(.30,.19,.055),step(.62,broad)),.55*crust);
        // Whatever the light, the eye is a little paler than the stone, and its slit is black.
        float slit=smoothstep(.10,.45,cut);
        m.colour=mix(m.colour,vec3(.36,.40,.17)*mix(1.,.02,slit),eye);
        m.cavity=mix(m.cavity,1.,eye);
        m.rough=mix(m.rough,.13,eye);
        lean*=1.-eye;
        wetness=max(.55*under*smoothstep(-.1,-.5,h),.8*eye);
        vec3 n=normalize(g+mat3(viewMatrix)*lean);
        return aired(lightUp(m,n,g,normalize(vFlow),vec2(p.x-.62*p.z,p.y)));
      }`})
}

// Slime over a dark back, spots, and the colour of a coal under the belly. wake is the share of
// the stride, stride its phase.
export function newt(time:{value:number},wake:{value:number},stride:{value:number}):MaterialFactory {
  return ctx=>{
    Object.assign(ctx.uniforms,{breath:time,wake,stride})
    return {...plain(ctx),
      vertex:`out vec3 body;
        uniform float breath,wake,stride;
        void deform(inout vec3 p,inout vec3 n,inout vec3 t){
          body=p;
          // Legs swing crosswise while the back bends, the flanks go in and out at rest.
          float limb=smoothstep(.30,.80,abs(p.x))*step(-2.,p.z), pair=p.x*p.z>0. ? 0. : 3.14159;
          p.z+=.26*wake*limb*sin(stride+pair);
          p.y+=.16*wake*limb*max(0.,cos(stride+pair));
          p.x+=.10*wake*sin(stride+1.1*p.z)*(1.-limb)+(.07+.10*wake)*sin(1.4*breath+1.5*p.z)*smoothstep(-1.3,-4.,p.z);
          p.xy+=n.xy*.018*sin(breath*2.6)*(1.-limb)*smoothstep(1.2,.4,abs(p.z));
        }`,
      surface:realmGLSL+`
        in vec3 body;
        vec3 surface(){
          settle();
          vec3 g=normalize(vNormal);
          float mottled=fleck(body.xz*1.7+body.y), wart=fleck(vec2(body.x+body.y,body.z)*9.);
          vec3 back=mix(vec3(.022,.034,.018),vec3(.060,.070,.028),mottled)*(.75+.5*wart);
          vec3 c=mix(back,vec3(.006,.008,.007),.85*vColour.b);
          c=mix(c,mix(vec3(.34,.105,.018),vec3(.42,.19,.035),mottled),vColour.g*smoothstep(.2,.6,.3+vColour.g*.5+.4*(wart-.5)+.2));
          float eye=smoothstep(.4,.7,vColour.r);
          c=mix(c,vec3(.030,.017,.003),eye);
          Matter m=Matter(c*mix(.5,1.,vTone),.5,vec3(0.,0.,1.),mix(.34+.2*wart,.08,eye),mix(.5,1.,vTone));
          wetness=.55;
          vec3 n=normalize(g+.16*vec3(dFdx(wart),dFdy(wart),0.)/max(.02,length(fwidth(body))*9.)*.02);
          return aired(lightUp(m,n,g,normalize(vFlow),body.xz));
        }`}
  }
}
