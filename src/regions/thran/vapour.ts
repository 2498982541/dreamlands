import { Mesh, SphereGeometry } from 'three'
import { random } from '../../core/random.ts'
import { batch, matrix, paint } from '../../vehicles/paint.ts'

// Thin, intersecting streamers. Thickness is the chord through each ellipsoid,
// softened where a nearer tower cuts the ray short.
export function vapour() {
  const rng=random('wind through the lanterns')
  const banks=[]
  for(const [x,y,z,a,size] of [[-82,-16,42,-1.42,.98],[51,-5,92,.22,1.11],
    [41,18,-63,-.34,.78],[-57,41,-36,.55,.74],[68,59,-9,-.6,.57],[48,6,-89,.04,1.04]]) {
    for(let i=-3;i<=3;i++) {
      const t=i*33*size,k=size*(1.15-.13*Math.abs(i))
      banks.push(matrix([x+t*Math.cos(a),y+t*.055+6*rng(),z-t*Math.sin(a)],
        [(47+rng()*37)*k,(7.5+rng()*13)*k,(21+rng()*26)*k],a))
    }
  }
  const shell=new Mesh(new SphereGeometry(1,14,9))
  shell.name='thran-mist'
  return paint(batch(shell,banks),`
    out vec3 localPoint, air, direction, path;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
      localPoint=p;
      air=(instanceMatrix*vec4(p,1.)).xyz;
      mat4 mv=modelViewMatrix*instanceMatrix;
      direction=p-inverse(mv)[3].xyz;
      path=mat3(instanceMatrix)*direction;
    }`,`
    in vec3 localPoint, air, direction, path;
    uniform highp sampler2D uNoise,uCover;
    uniform vec3 uDay;
    uniform float uTime;
    float veil;
    // Adjacent noise slices share texels at their boundary.
    vec4 eddy(vec3 p) {
      vec2 slice=vec2(37.,19.);
      vec2 uv=p.xy+floor(p.z)*slice;
      return mix(textureLod(uNoise,uv/128.,0.),textureLod(uNoise,(uv+slice)/128.,0.),
        smoothstep(0.,1.,fract(p.z)));
    }
    vec3 surface() {
      vec3 ray=normalize(direction);
      float chord=clamp(-dot(localPoint,ray),0.,1.);
      vec3 p=air+path*(.67*chord/length(direction))+vec3(uTime*.002,0.,-uTime*.0008);
      vec4 large=eddy(p*.061);
      vec4 curl=eddy(p*.174+large.xyz*1.43);
      vec4 edge=eddy(p*.476+curl.xyz*1.82);
      float fine=eddy(p*1.51+edge.xyz).y;
      float density=.41*large.y+.32*curl.y+.18*edge.x+.09*fine;
      float cloud=smoothstep(.38,1.04,chord+1.53*(density-.52));
      float hit=texelFetch(uCover,ivec2(gl_FragCoord.xy),0).r;
      float stop=hit>0.?smoothstep(0.,13.,hit+vView.z):1.;
      veil=stop*.71*cloud*smoothstep(3.,31.,length(vView))*smoothstep(0.,.4,chord);
      float lit=smoothstep(-.8,.85,localPoint.y+.96*large.x+.54*curl.x+.41*edge.x-.67);
      vec3 noon=mix(vec3(.46,.55,.79),vec3(1.34,1.29,1.17),lit);
      vec3 dusk=mix(vec3(.39,.26,.53),vec3(1.24,.68,.53),lit);
      return mix(noon,dusk,uDay.y)*(.91+.18*fine)*max(.1,max(uDay.x,.84*uDay.y));
    }`,{},'veil')
}
