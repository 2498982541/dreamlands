export const cuts = `
uniform float uRenderScale;
// A periodic box integral with duty d. Integer phase is the centre of a cut.
float integral(float a, float d) {
  float x = a+.5*d;
  return floor(x)*d + min(fract(x),d);
}
float band(float h, float w, float duty) {
  h = fract(h+.5)-.5;
  float a = integral(h+.5*w,duty) - integral(h-.5*w,duty);
  return mix(a/w,duty,smoothstep(.25,.48,w));
}
float family(float h, vec2 grad, float duty, float spacing) {
  float f = max(1.e-6,length(grad));
  // The finest cut is a centimetre wide in chart space, even when
  // a hull or a fold of cloth fills the whole field of view.
  float k = clamp(log2(period/(spacing*f*uRenderScale)),-10.,5.);
  float rate = exp2(floor(k))/period;
  float w = f*rate;
  return mix(band(h*rate,w,duty),band(h*rate*2.,w*2.,duty),smoothstep(.0,1.,fract(k)));
}
float family(float h, float duty, float spacing) { return family(h,vec2(dFdx(h),dFdy(h)),duty,spacing); }
float hatch(vec2 q, float value, float spacing) {
  // Union A + B - AB. Solve for A to leave the linear mean unchanged.
  float b = .18*smoothstep(.26,.51,value)*(1.-smoothstep(.51,.79,value));
  float a = (value-b)/(1.-b);
  float x = family(q.y,a,spacing);
  float y = family(.82*q.x+.57*q.y,b,spacing*1.18);
  return x + y*(1.-x);
}
`
export const engraving = `
// Gentle ground stays near black with a few fine cuts. The light belongs to
// steep rock and, wherever the slope breaks, to the edge itself.
float bitten(float up, float edge) {
  return mix(1.,.11+.37*edge,smoothstep(.47,.83,up));
}
// The tool bites harder along a vein, skips and rejoins the same path.
// Warp in metres so the cut stays put as the nested families change.
float incision(vec2 uv, float value, vec3 tool) {
  vec2 q = uv/period;
  float vein = fleck(q*vec2(.021,.086))-.5;
  float grain = fleck(q*vec2(.13,.67)+vein)-.5;
  float scratch = fleck(q*vec2(.78,2.8)+grain*.56)-.5;
  float dust = fleck(q*vec2(3.1,11.))-.5;
  float bite = (.32*vein+.69*grain+1.16*scratch+.78*dust);
  float strength = clamp(value+tool.z*bite*min(.48,2.7*value),0.,.96);
  uv.y += period*tool.y*(6.1*vein+1.05*grain+.36*scratch+.074*dust);
  uv.x += period*tool.y*(grain+vein*3.);
  return hatch(uv,strength,tool.x);
}
vec3 carvedWithTool(vec3 n, vec3 flow, vec2 uv, float tone, vec3 colour, float weight, vec3 tool) {
  return weight*aired(worked(n,flow,uv,tone,colour*uInks[vInk]));
}
vec3 carved(vec3 n, vec3 flow, vec2 uv, float tone, vec3 colour, float weight) {
  return carvedWithTool(n,flow,uv,tone,colour,weight,vec3(0.));
}
`
