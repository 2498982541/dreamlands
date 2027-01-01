import { plain, type MaterialFactory } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'

// A polished roof still catches the last light when its base is in shadow.
const bright=realmGLSL.replace('uniform int uLook;','const int uLook=0;')
export const enamel:MaterialFactory=ctx=>({
  ...plain(ctx),
  surface:bright+`
    uniform vec3 uDay;
    vec3 surface() {
      vec3 n=normalize(vNormal), eye=-normalize(vView);
      vec3 rgb=impasto(n,normalize(vFlow),vChart,vTone,vColour,1.);
      float edge=pow(1.-clamp(dot(n,eye),0.,1.),3.);
      float light=.13+.87*max(uDay.x,.82*uDay.y);
      float air=exp(-length(vView)/uHazeDistance);
      if(vMatter==1) {
        vec3 reflected=reflect(-eye,n)*mat3(viewMatrix);
        float sun=pow(max(0.,dot(reflected,uSun)),36.);
        float sky=smoothstep(-.18,.48,reflected.y);
        float flash=pow(max(0.,dot(reflected,normalize(vec3(-.69,.43,.58)))),23.);
        float gleam=.046+.26*sky+.94*grey(rgb)+.096*edge;
        float fire=${ctx.object.name.includes('-gold')?'uDay.y*smoothstep(.24,.94,uDay.y)':'0.'};
        vec3 metal=vec3(1.,.414,.027)*(gleam+fire*(.52+1.31*gleam));
        metal+=vec3(1.,.87,.56)*(sun*3.1+flash*1.21+.12*fire);
        rgb=mix(rgb,metal*light*(.39+.61*vColour.r),air*.88);
      } else if(vMatter==3) {
        float heat=.063+1.51*(1.-uDay.x);
        rgb=rgb*.24+vec3(1.,.43,.091)*heat*air;
      } else if(vMatter==0) {
        float facing=.5+.5*dot(n,mat3(viewMatrix)*uSun);
        vec3 bounce=mix(vec3(.166,.179,.32),vec3(.38,.261,.16),facing);
        rgb+=air*light*(.57+edge)*bounce*vColour*occlusion();
      }
      return rgb;
    }`,
})
