export const oils = `
vec3 oils(vec3 n, vec3 flow, vec2 uv, float tone, vec3 colour, bool glaze) {
  return aired(worked(n,flow,uv,tone,colour));
}
vec3 impasto(vec3 n, vec3 flow, vec2 uv, float tone, vec3 colour, float weight) {
  return weight*aired(worked(n,flow,uv,tone,colour));
}
vec3 sublime(vec3 n, vec3 flow, vec2 uv, float tone, vec3 colour, float weight) {
  return impasto(n,flow,uv,tone,colour,weight);
}
`
