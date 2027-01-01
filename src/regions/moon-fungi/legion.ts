import { materials } from '../../render/material-layout.ts'

// The same twelve attitudes at every distance. Neck and tail weights come from the Ulthar rig.
export const legion=`
  uniform float age,seconds;
  uniform vec3 uTraveller;
  mat2 rotateBy(float a) {
    return mat2(cos(a),sin(a),-sin(a),cos(a));
  }
  void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
    vec3 jump=vColour-.5;
    vec3 seed=instanceMatrix[3].xyz+vec3(780.,80.,-620.);
    float s=dot(seed.xz,vec2(.781,.396));
    float habit=floor(12.*fract(s));
    vec2 centre=seed.xz-vec2(104.,-334.);
    float d=length(centre);
    float fur=fract(s*.1887);
    vColour=vec3(mix(.051,.85,pow(fur,2.1)));
    vInk=int(inkTone.x);
    vTone*=.87;
    float size=length(instanceMatrix[0].xyz);
    bool scout=d>15.&&d<48.&&dot(centre,instanceMatrix[2].xz)>0.;
    float watch=scout?1.-smoothstep(3.36,4.15,age):0.;
    if(vInk==${materials.bone.layer}) {
      vec3 eye=vec3(.015*sign(p.x),.336,.152);
      p+=(p-eye)*.52*watch;
    }
    float glance=(.57*sin(1.47*habit)+.29*sin(seconds*1.2+s))*(1.-.78*watch);
    float lean=.23*cos(2.79*habit)+.16*sin(.89*seconds+s);
    vec3 head=p-vec3(0.,.257,.07);
    head.yz=rotateBy(lean)*head.yz;
    head.xz=rotateBy(glance)*head.xz;
    p=mix(p,head+vec3(0.,.257,.07),uv.x);
    n.xz=rotateBy(glance*uv.x)*n.xz;
    p.x+=p.y*.086*cos(habit);
    p.y*=1.+.063*sin(habit+1.);
    float tip=uv.y*smoothstep(.0,.132,p.x);
    float curl=.45+.55*sin(seconds*1.7+s);
    p.y+=tip*(.038+.097*curl+.074*cos(habit));
    p.xz=rotateBy(tip*(.2+.33*sin(habit)+.32*curl))*p.xz;
    float flight=clamp((age-3.32-.025*(45.-min(45.,d))-.84*fract(s*3.73))*.94,0.,1.);
    float arc=4.*flight*(1.-flight);
    if(scout) {
      p.y-=.49-.30*smoothstep(1.92,2.37,age-.23*fract(s))-.19*smoothstep(3.36,4.,age);
    } else {
      p+=jump*smoothstep(0.,.38,arc);
      p.z-=min(d*.43,6.3)*(1.-flight)/size;
      p.y+=arc*(3.1+2.7*fract(s*.71))/size;
      if(flight==0.) p.y-=13.;
    }
    vec2 away=seed.xz-uTraveller.xz;
    p.xz+=transpose(mat2(instanceMatrix[0].xz,instanceMatrix[2].xz))*away
      *(.43*(1.-smoothstep(.25,.77,length(away)))/(max(.15,length(away))*size*size));
  }
`
