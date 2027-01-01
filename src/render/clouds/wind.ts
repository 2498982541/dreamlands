// Turn the whole cloud field, including its cuts. The slower crosswind rolls
// the banks up and down without accumulating shear over a long voyage.
export const cloudWind = `
vec3 cloudRay(vec3 ray,float time) {
  float turn=time*.000058;
  float c=cos(turn),s=sin(turn);
  ray.xz=mat2(c,s,-s,c)*ray.xz;
  float swell=.024*sin(5.*ray.x+3.*ray.z+time*.00089)
             +.013*sin(7.*ray.z-4.*ray.y-time*.00127);
  return normalize(ray+vec3(0.,swell,0.));
}
`
