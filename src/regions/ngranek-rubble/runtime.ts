import { DoubleSide } from 'three'
import type { Attach } from '../../core/site.ts'
import { reach } from '../hatheg-kla/display.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { plain } from '../../render/material.ts'
import { random } from '../../core/random.ts'
import { light, type Puff } from '../pnath/flames.ts'

export const attach: Attach = async rt => {
  const {root,use}=rt
  reach(rt,{'fallen-stone':70,'fallen-':195})
  const beam=kindle(rt.gpu,rt.site,[{at:[-9,50,-8],ink:0xd9e2ff,power:5.8,reach:82}])
  const dust=await use('dust',ctx => ({...plain(ctx),side:DoubleSide,alpha:'thread',
    surface:`
      uniform highp sampler2D uNoise;
      uniform float uTime;
      float thread;
      float soft(vec2 p) { vec2 i=floor(p),f=p-i; return textureLod(uNoise,(i+f*f*(3.-2.*f)+.5)/128.,0.).r; }
      vec3 surface() {
        float s=vColour.x*91., high=vUv.y*150., fall=mod(uTime*.11,12800.), x=vUv.x*2.-1.;
        // Slow clouds drift down within the veil, fine grain runs through them.
        float cloud=soft(vec2(x*2.1+s,high*.11+fall*.5)), wisp=soft(vec2(x*6.3+s*2.+cloud*1.5,high*.21+fall)), grain=soft(vec2(x*23.+s,high*.9+fall*3.1));
        float body=cloud*.52+wisp*.34+grain*.14;
        float rim=1.-smoothstep(.15,.98,abs(x)+.55*(cloud-.5));
        float d=length(vView), facing=abs(dot(normalize(vNormal),normalize(vView)));
        thread=.16*smoothstep(.34,.74,body)*rim*smoothstep(.04,.45,facing)*(1.-smoothstep(.45,1.,vUv.y))*smoothstep(3.,14.,d);
        // The beam from the opening whitens it above, the heap leaves its own grey below.
        return mix(vec3(.105,.110,.125),vec3(.30,.34,.42),smoothstep(.0,.35,vUv.y)*(.4+.9*wisp));
      }`}))
  dust.renderOrder=3
  root.add(dust)
  const rng=random('dust of the opening')
  const cloud=await light(rt,{mist:Array.from({length:26},()=>{
    const a=rng()*6.28, r=9*rng(), w=5+7*rng()
    return {at:[-9+r*Math.cos(a),17-.35*r+2*rng(),-8+r*Math.sin(a)] as const,w,h:.6*w,ink:[.15,.16,.19] as const}
  }) as Puff[]})
  return () => { beam.put(); cloud.put(); root.remove(dust) }
}
