import type { Vec3 } from '../../core/frames.ts'

// Lengths divide this one, so the drift can wrap without a jump.
const span=1048576
export const base=1450, top=3300, bend=620000

// A fresh wind in real time, thirty dream seconds to one of ours.
export function drift(seconds:number,out:{set(x:number,y:number):unknown}) {
  out.set((seconds*.31)%span,(seconds*.13)%span)
}

// Fair over the Oukranos, broken over the Skai, banks towards the sea. No two days alike.
export function overcast([x,,z]:Vec3,hours:number) {
  const place=.5*Math.sin(x/5100+1.7)*Math.cos(z/4300)+.5*Math.sin((x+z)/9100)
  const day=.6*Math.sin(hours/9.1)+.4*Math.sin(hours/3.7+x/16000)
  return .43+.05*place+.05*day
}

// Where the clouds stand, seen from above, in metres that travel with the wind.
export const weatherGLSL=`
uniform sampler2D uSkyNoise;
uniform vec2 uDrift;
uniform float uOvercast;
vec4 airNoise(vec2 p) {
  vec2 i=floor(p),f=p-i;
  f=f*f*f*(f*(f*6.-15.)+10.);
  return textureLod(uSkyNoise,(i+f+.5)/128.,0.);
}
float weather(vec2 p) {
  vec4 wide=airNoise(p/8192.), mid=airNoise(p/2048.+wide.gb*.8);
  float near=airNoise(p/1024.+31.5).b;
  float c=.36*wide.r+.44*mid.r+.20*near;
  return smoothstep(1.-uOvercast-.06,1.-uOvercast+.24,c);
}
`
