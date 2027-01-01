import { InstancedMesh, Mesh, Vector3 } from 'three'
import type { Description, MaterialContext } from '../../render/material.ts'
import { looks } from '../../render/matter.ts'
import type { SiteRuntime } from '../../core/site.ts'

export const gilded=new Set(['inganok','urg','selarn'])
const bare=/^(foliage-|rock-|ritual-fire|onyx-flags|paved-way|runlets|stain|stiff-gait|offshore)/

// The shared dark look desaturates all matter, including bronze. Give only the
// exposed metal its warm reflection, leaving the stone, cloth and shadows alone.
// It belongs to the one program the town is linked with: nobody arrives before the gold.
export function gild({object}:MaterialContext,base:Description):Description {
  if(bare.test(object.name)) return base
  // These three sites always use dark. Let the driver discard the other
  // three finishes from the shared shader even on the small filigree facets.
  const stone=base.surface.replace('uniform int uLook, uFireCount;',`uniform int uFireCount; const int uLook=${looks.indexOf('dark')};`).replace('vec3 surface()','vec3 dressed()')
  return {...base,surface:stone+`
    vec3 surface() {
      vec3 c=dressed();
      if(vMatter==1) {
        vec3 n=normalize(vNormal), eye=-normalize(vView);
        vec3 sky=normalize(vec3(-.33,.7,.44));
        float ray=max(dot(n,normalize(sky+eye)),0.);
        float glint=pow(ray,54.);
        float gold=.23+dot(c,vec3(.42,1.13,.14));
        vec3 leaf=vec3(1.,.48,.026)*gold+vec3(1.8,1.27,.41)*glint;
        c=mix(c,leaf,exp(-.0018*length(vView)));
      } else if(vMatter==3&&vColour.r>.8&&vColour.b<.15) {
        float fire=.48+.72*pow(abs(dot(normalize(vNormal),normalize(vView))),5.);
        c=c*.13+vec3(1.,.294,.022)*fire*exp(-length(vView)*.003);
      }
      return c;
    }`}
}

// Fill the near opaque walls before drawing the landscape behind them.
export function nearFirst({root}:SiteRuntime) {
  const centre=new Vector3(), parts=[...root.children]
  for(const part of parts) part.renderOrder=/^(lodge-court|outer-terraces|paved-way|caravan-yard)$/.test(part.name)?-1:-2
  return ()=>{
    for(const part of parts) for(const m of part.children) if(m instanceof Mesh) {
      const sphere=m instanceof InstancedMesh?m.boundingSphere!:m.geometry.boundingSphere
      centre.copy(sphere.center).applyMatrix4(m.matrixWorld)
      m.renderOrder=Math.floor((centre.length()-.34*sphere.radius)/4)
    }
  }
}
