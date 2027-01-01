import { DoubleSide } from 'three'
import { attachGarden } from '../../render/extensions/flora.ts'
import { plain } from '../../render/material.ts'
import { live, shade } from '../_kit-west/live.ts'
import { breadth, reach } from './shade.ts'

const ease=(t:number)=>{ const k=Math.max(0,Math.min(1,t)); return k*k*(3-2*k) }

import { gold, night, type Ink, type Lamp } from '../_kit-west/night/index.ts'

// Something shines up out of the well. The lanterns on the four walks keep their distance.
const deep:Ink=[.30,1.35,.95]
const lamps:Lamp[]=[{at:[0,1.5,0],as:'glow',ink:deep,power:4.5,reach:12}]
for(const [i,r] of [14,24,34].entries()) lamps.push({at:[i%2?3:-3,2.4,r],foot:0,ink:gold,power:1.9,reach:9,late:i===1?.6:0},{at:[i%2?-3:3,2.4,-r],foot:0,ink:gold,power:1.9,reach:9})

export const attach=live([{kind:'gardener',action:'stand',path:[[3.7,0,-.3]],yaw:-1.4}],async rt=>{
  attachGarden(rt)
  // In the hour before noon the shadows let go of the sun and turn, all together, to the well.
  const turned={value:0}
  const off=await shade(rt,'noon-shade',ctx=>{
    ctx.uniforms.turned=turned
    return {...plain(ctx),side:DoubleSide,alpha:'cover',
      vertex:`uniform float turned;
        uniform vec3 uSun;
        out vec4 lies;
        out vec2 ground;
        void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
          vec2 in_=normalize(t.xz), side=vec2(in_.y,-in_.x), q=vChart;
          vec2 foot=p.xz-uv.x*(in_*q.y*${reach.toFixed(2)}+side*q.x*${breadth.toFixed(2)});
          vec2 sun=-normalize(uSun.xz+vec2(1.e-4));
          float from=atan(sun.y,sun.x), to=atan(in_.y,in_.x), by=mod(to-from+3.14159,6.28318)-3.14159;
          float a=from+by*turned;
          vec2 way=vec2(cos(a),sin(a));
          // As long as the sun has it, the shadow has the length the sun gives it.
          float given=min(1.,length(uSun.xz)/max(.2,uSun.y)*6.2/${reach.toFixed(2)});
          p.xz=foot+uv.x*(way*q.y*${reach.toFixed(2)}*mix(given,1.,turned)+vec2(way.y,-way.x)*q.x*${breadth.toFixed(2)});
          p.y+=.05+.0016*length((modelViewMatrix*vec4(p,1.)).xyz);
          lies=vec4(q,uv);
          ground=p.xz;
        }`,
      surface:`uniform highp sampler2D uNoise;
        uniform float turned,uTime;
        uniform vec3 uDay;
        in vec4 lies;
        in vec2 ground;
        float cover;
        float soft(vec2 p) { vec2 i=floor(p),f=p-i; return textureLod(uNoise,(i+f*f*(3.-2.*f)+.5)/128.,0.).r; }
        vec3 surface() {
          vec2 q=vec2(lies.x*${breadth.toFixed(2)},lies.y*${reach.toFixed(2)});
          float s=lies.w*90., sway=.10*sin(uTime*.05+s)*lies.y;
          q.x+=sway;
          // The bole, two boughs, and a crown through which the light falls in drops.
          float bole=smoothstep(.34,.10,abs(q.x+.18*sin(q.y*.9+s)))*smoothstep(-.1,.3,q.y)*(1.-smoothstep(4.4,6.,q.y));
          float fork=smoothstep(.24,.05,abs(abs(q.x)-.52*(q.y-2.2)))*step(2.2,q.y)*(1.-smoothstep(3.8,5.2,q.y));
          vec2 c=(q-vec2(0.,6.1))/vec2(3.1,3.0);
          float leaf=soft(q*1.25+s), fine=soft(q*3.9+s*1.7), edge=length(c)+.62*(leaf-.5)+.24*(fine-.5);
          float crown=smoothstep(1.02,.72,edge)*mix(.72,1.,smoothstep(.36,.50,.55*leaf+.45*fine));
          cover=max(max(bole,fork)*.95,crown)*.60*turned*smoothstep(7.4,8.8,length(ground))*smoothstep(.15,.6,uDay.x)*(1.-smoothstep(120.,190.,length(vView)));
          return vec3(.020,.022,.045);
        }`}
  })
  const dark=night(rt,{lamps})
  const stop=rt.events.on('tick',({clock})=>{ turned.value=ease((1.9-Math.abs(clock.hour-12.2))/1.3) })
  return ()=>{ dark(); stop(); off() }
})
