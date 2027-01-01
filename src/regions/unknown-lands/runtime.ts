import type { Attach } from '../../core/site.ts'
import { cliffs } from '../_kit-rock/cliff.ts'

// Beyond the margin the ridges recede into the sheet.
const far=`
  float d=length((modelViewMatrix*vec4(p,1.)).xyz);
  p.y*=1.-.92*smoothstep(230.,420.,d);`
export const attach:Attach=async rt=>{
  const off=await Promise.all(['folds','ribs'].map(name=>cliffs(rt,name,4,far)))
  return ()=>{ for(const free of off) free() }
}
