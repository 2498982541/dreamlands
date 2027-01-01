export const night = `
vec3 starSeed(vec3 k) {
  vec3 q=fract(k*vec3(.1031,.103,.0973));
  q+=dot(q,q.yxz+33.33);
  return fract((q.xxy+q.yxx)*q.zyx);
}

// Cut the unit sphere through a volume of pinpricks. No polar singularities
// or longitude seam when looking straight up, down or into the north.
float stars(vec3 p, float density, float radius) {
  vec3 seed=starSeed(floor(p));
  vec3 q=fract(p)-.22-.56*seed;
  float area=radius*radius;
  vec3 x=dFdx(p), y=dFdy(p);
  float spread=area+.16*(dot(x,x)+dot(y,y));
  float w=dot(q,q)/spread;
  return (area/spread)*smoothstep(1.-density,1.,seed.x)*(exp(-w)+.076*exp(-w*.116));
}

// Crooked rivers of stars. Each bends about its own axis, so none of them
// share a vanishing point, and they thin out and part before they meet.
float rivers(vec3 ray, float curl) {
  vec4 slow=noise4(ray.xy*2.3+ray.z*vec2(1.7,-2.1)), quick=noise4(ray.xy*6.1+ray.z*vec2(-3.7,2.9)+slow.rg);
  vec4 bend=.84*(slow-.5)+.23*(quick-.5);
  vec4 off=vec4(dot(ray,vec3(.31,.93,-.21)),dot(ray,vec3(.88,-.19,.44)),
    dot(ray,vec3(-.52,.71,.47)),dot(ray,vec3(.63,.66,-.41)))+vec4(.11,.27,.38,-.3)+bend;
  vec4 width=.021+.085*quick.wzyx*quick.wzyx;
  vec4 river=exp(-off*off/(width*width))*smoothstep(.22,.7,slow.gbar);
  return min(1.,dot(river,vec4(1.,.8,.7,.9)))*(.35+.9*curl);
}

vec3 constellations(vec3 ray, float polar, float voidLight) {
  vec2 dust=ray.xy*4.7+ray.z*vec2(2.9,-2.7);
  float curl=storm(dust+noise4(dust*1.8).rg*.51);
  float stream=rivers(ray,curl)*polar;
  float bank=exp(-8.*abs(ray.y-.43*ray.x+.1*ray.z+.49*(curl-.5)));
  float mist=bank*pow(curl,3.)*(.54+2.7*voidLight);
  vec3 gas=vec3(.039,.091,.219)*mist+vec3(.116,.067,.184)*mist*smoothstep(.4,.73,curl);
  gas+=vec3(.006,.013,.036)*stream*curl;
  float density=.036+.19*bank*(1.-.6*polar)+.92*stream;
  float fine=stars(ray*217.,density,.131);
  float sharp=stars(ray*83.,.035+.7*density,.079);
  vec3 light=mix(vec3(.35,.59,1.),vec3(1.,.94,.71),curl);
  float time=uTime/30.;
  vec2 wake=vec2(.37*sin(.049*time),.32*cos(.037*time));
  float veil=1.-smoothstep(.089,.24,length(ray.xy-wake)+.094*(curl-.5));
  float absence=smoothstep(.58,.98,sin(.088*time))*veil*polar;
  return gas+light*(1.-absence)*(.85*fine+sharp*3.7);
}

vec3 moonFace(vec3 rgb,vec3 ray,vec3 axis,float radius,float phase,float polar) {
  vec3 right=normalize(cross(axis,vec3(0.,1.,0.)));
  vec2 q=vec2(dot(ray,right),dot(ray,cross(right,axis)))/radius;
  float r=length(q);
  if(dot(axis,ray)<.87) return rgb;
  float z=sqrt(max(0.,1.-r*r));
  vec2 uv=q/(.75+.25*z);
  float basin=storm(uv*4.8+.57*noise4(uv*5.).rg);
  float sea=smoothstep(.39,.6,basin+.041*noise4(uv*76.).a);
  vec3 tint=mix(vec3(.72,.85,1.),vec3(1.,.835,.557),polar);
  float limb=dot(vec2(q.x,z),vec2(sin(phase),-cos(phase)));
  float sun=smoothstep(-.025,.051,limb);
  float w=.63*uv.y-.31*uv.x+.05*(basin-.5)+.24*q.x*q.x;
  float value=mix(.028+.091*sea,.29+.51*sea+.09*z,sun);
  float hatch=family(w,value,3.48);
  float rim=exp(-90.*abs(1.-r))*smoothstep(-.12,.5,limb);
  vec3 face=tint*(hatch*(.24+sun*1.08)+rim*.5)+vec3(.004,.009,.028);
  // Only the lit limb shines into the dark. The other side is just missing stars.
  float glow=smoothstep(-.35,.8,dot(normalize(q),vec2(sin(phase),0.)));
  return mix(face,rgb,smoothstep(.991,1.009,r))+tint*glow*(.12*exp(-9.*abs(r-1.))+.028*exp(-r));
}
`
