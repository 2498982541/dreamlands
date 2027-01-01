import { crops, fieldsGLSL } from './fields.ts'

// The colour of living ground, one function for the turf at the feet and for the
// hills behind, so that nobody sees where the grass ends.
export const swardGLSL=`
${fieldsGLSL}
vec4 swardNoise(sampler2D field,vec2 p) {
  vec2 i=floor(p),f=p-i;
  f=f*f*(3.-2.*f);
  return textureLod(field,(i+f+.5)/128.,0.);
}
vec3 swardAt(sampler2D field,vec2 p,vec3 meadow,float wet,vec4 plot,out float tall) {
  vec4 wide=swardNoise(field,p/310.), mid=swardNoise(field,p/71.+7.), near=swardNoise(field,p/15.+wide.gb*3.);
  float dry=clamp(.62*wide.r+.36*mid.g+.22*(near.r-.5)-.55*(wet-.35),0.,1.);
  vec3 lush=vec3(.078,.099,.026), green=vec3(.128,.143,.040), gold=vec3(.262,.208,.085);
  vec3 c=dry<.45 ? mix(lush,green,smoothstep(.05,.45,dry)) : mix(green,gold,smoothstep(.45,.95,dry));
  // Each country keeps a share of its own green.
  float ink=dot(meadow,vec3(.24,.67,.09));
  c=mix(c,meadow*(dot(c,vec3(.24,.67,.09))/max(.02,ink)),.24);
  tall=.45+.55*mid.b+.35*(wet-.4)-.25*dry+.3*(near.g-.5);
  if(plot.x>=0.) {
    float k=plot.x;
    if(k<${crops.pasture}) { c=mix(c,vec3(.112,.152,.034),.6); tall=tall*.4+.12; }
    else if(k<${crops.hay}) { c=mix(c,vec3(.185,.182,.055),.5); tall=tall*.6+.55; }
    else if(k<${crops.wheat}) { c=vec3(.36,.262,.105)*(.86+.28*near.r); tall=.95; }
    else if(k<${crops.stubble}) { c=vec3(.335,.245,.115)*(.86+.28*near.r); tall=.35; }
    else if(k<${crops.plough}) { c=vec3(.128,.088,.055)*(.86+.28*near.r); tall=0.; }
  }
  return c*(.84+.32*near.b);
}
`
