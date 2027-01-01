import { BackSide, DoubleSide, FrontSide } from 'three'
import { rockGLSL } from '../../render/look.ts'
import { materials } from '../../render/material-layout.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { end, join, origin } from './track.ts'

// vColour: how much of the torn cloud and how much of the sky a stone still
// sees. vCurvature: the bend of its surface, positive along an arris.
const onyx = `
${realmGLSL}
${rockGLSL}
uniform vec3 uWorldEye;
vec3 surface() {
  vec3 e = -normalize(vView);
  vec3 n = normalize(vNormal);
  // Smooth over the worn swells, sharp across a break.
  vec3 plate = normalize(cross(dFdx(vView),dFdy(vView)));
  n = normalize(mix(plate,n,smoothstep(.86,.97,dot(plate,n))));
  vec3 N = n*mat3(viewMatrix);
  vec3 p = uWorldEye+vView*mat3(viewMatrix)-vec3(${origin});
  float r = length(vView);
  int stone = int(vUv.y+.5);
  if(stone==5) return vec3(0.);
  settle();
  // The break of the rock itself lies under every cut of the graver.
  vec3 near = vView*mat3(viewMatrix), lean;
  px = dFdx(near); py = dFdy(near);
  Matter m;
  if(N.y>.68) m = laid(${materials.granite.layer},1,p,N,2.3,lean);
  else m = cragAt(${materials.strata.layer},${materials.granite.layer},p,N,.35,lean);
  vec3 B = normalize(N+1.3*lean);
  float level = smoothstep(.5,.86,N.y);
  bool side = abs(N.x)>abs(N.z);
  // Along the bed and up the wall, or across the open floor.
  vec2 q = level>.5 ? p.xz : vec2(side ? p.z : p.x,p.y);
  vec2 run = level>.5 ? vec2(.21,.17) : vec2(.52,.021);
  float broad = fleck(q*run*.27+vec2(.31,.17))-.5;
  float streak = fleck(q*run+broad*.8)-.5;
  float fine = fleck(q*run*vec2(4.7,5.3)+streak)-.5;
  float sun = vColour.r*max(0.,dot(B,vec3(-.891,.352,.287)))*step(0.,dot(N,vec3(-.891,.352,.287))+.1);
  float sky = vColour.g*(.36+.64*max(0.,B.y));
  bool pit = p.x<-4. && p.z>${end.toFixed(1)} && p.z<${join.toFixed(1)};
  // The light does not go down there with you.
  float die = pit ? exp(min(0.,p.y+8.)/150.) : 1.;
  float rough = max(0.,.9+mix(2.3,.5,level)*streak+mix(1.7,.6,level)*broad+mix(1.2,.45,level)*fine);
  float tone = ((pit ? .03 : mix(.25,.03,smoothstep(.22,.55,vColour.g)))*sky+mix(.115,.1,level)*sun*(.45+.55*sky)+(pit ? .04 : .0)*level*sky)*(.55+.75*vTone)*rough;
  tone *= 2.4*mix(.45,1.45,m.height)*mix(.4,1.,m.cavity);
  // Black sand has drifted over the floors. It gives nothing back.
  tone *= 1.-level*(.3+.45*smoothstep(.0,.3,broad+.3*streak));
  // Grooves of a chisel as long as a mast, all but gone.
  float hand = p.y*.83+(side ? p.z : p.x)*(vTone>.5 ? .43 : -.31)+1.9*broad;
  float groove = mix(.5,smoothstep(.34,.5,abs(fract(hand/1.35)-.5)),bandwidth(hand/1.35));
  tone *= 1.+(1.-level)*(groove-.5)*.62*smoothstep(-.05,.21,broad+.3*streak);
  // Frost opened the bed.
  float bed = (p.y+2.6*broad+.5*streak)/(pit ? 7.4 : 3.1)+.31*fleck(q*.043);
  float seam = (1.-smoothstep(.0,.055,abs(fract(bed)-.5)))*bandwidth(bed*3.);
  tone *= 1.-.8*(1.-level)*seam*smoothstep(-.2,.1,streak);
  // The road is one bed, cracked across by all that was dragged over it.
  float crack = p.z*.37+p.x*.09+1.7*broad+.21*streak;
  crack = (1.-smoothstep(.0,.03,abs(fract(crack)-.5)))*bandwidth(crack*7.);
  tone *= 1.-.85*level*crack;
  // The wall splits upright too, in long broken lines.
  float cleft = (side ? p.z : p.x)*.43+1.3*broad+.33*streak+.021*p.y;
  cleft = (1.-smoothstep(.0,.035,abs(fract(cleft)-.5)))*bandwidth(cleft*6.);
  tone *= 1.-.9*(1.-level)*cleft*smoothstep(-.12,.12,fine+streak);
  // Every arris is worn round. That curve is what catches the cloud.
  float edge = smoothstep(.16,.62,vCurvature+.3*fine)*(.25+.75*clamp(N.y+.42,0.,1.)*(1.-.88*level))*(.35+.65*sky);
  float arris = edge*(.04+.32*vColour.r*(.4+.6*vColour.g)+.11*sky)*max(0.,.8+2.3*streak+1.1*fine);
  tone *= 1.-.55*smoothstep(.05,.5,-vCurvature);
  tone *= die;
  // What is not lit is black, and stays black over a whole wall.
  tone *= tone/(tone+.022);
  tone += arris*die;
  if(pit) {
    // The violet damp gives a little back. It finds lip and tread of every floor, so that one can
    // count them down, and leaves the walls between them black. The cuts at the rim and close by have
    // the cloud already.
    float keep = mix(.34,1.,die)*(1.-smoothstep(-95.,-30.,p.y))*smoothstep(25.,120.,r), lip = smoothstep(.06,.42,vCurvature+.22*fine);
    tone += keep*(lip*(.055+.11*clamp(N.y+.4,0.,1.))*max(0.,.8+1.9*streak)+rough*(.35+1.1*m.height*m.cavity)*mix(.013,.030,level));
  }
  // From afar the cliff is one dark mass among the others.
  float off = smoothstep(180.,900.,r);
  if(!pit && level<1.) {
    // Between the walls only the strip of sky is left. It finds the lip of every bed,
    // strongest above, and a breath of it comes back from the road.
    float way = p.z<=14. ? .046*p.z : .644-.91*min(112.,p.z-14.)-166.724*clamp((p.z-126.)/515.,0.,1.);
    float above = max(0.,p.y-way), high = smoothstep(1.,30.,above), below = fract(bed)-.5;
    float shelf = smoothstep(-.17,-.07,below)*(1.-smoothstep(-.06,-.02,below))*bandwidth(bed*3.);
    float torn = smoothstep(-.10,.20,broad+.55*streak);
    float rift = smoothstep(.10,.30,fine+.6*streak)*smoothstep(-.05,.15,broad);
    tone += (1.-level)*(1.-.75*off)*(shelf*torn*(.10+.20*high)+rift*(.04+.09*high)+rough*(.014+.034*high+.045*exp(-above/2.4))*(.35+1.1*m.height*m.cavity));
  }
  vec2 cut = level>.5 ? vec2(p.z+.3*p.x,p.x-.27*p.z) : vec2(q.y,q.x+.07*q.y);
  tone *= 1.-.72*off;
  vec3 ink = mix(uInks[0],uInks[1],clamp(.25+2.6*tone+.3*N.y+streak*.4,0.,1.));
  ink = mix(ink,vec3(grey(ink)),.8*off);
  ink = mix(ink,uInks[2],.14*smoothstep(.2,.6,edge)*vColour.r);
  // Rust that lives on nothing, in very few places, never out of the light.
  float bloom = smoothstep(.3,.41,broad)*smoothstep(.06,.26,fine+.4*streak)*sky*die*exp(-r/160.);
  ink = mix(ink,vec3(.5,.23,.13),.65*bloom);
  tone += .035*bloom;
  float glint = smoothstep(.7,.97,(reflect(-e,n)*mat3(viewMatrix)).y+.7*streak+.3*fine)*sky*(1.-level)*die;
  vec3 c = vec3(.0021,.0018,.0032)+graver(3.2*tone,cut,m.height,ink)+ink*((pit ? .02 : .055)*glint*rough);
  if(stone==4) c = uInks[2]*vTone*max(0.,.4+fine+streak)*.6;
  vec3 air = vec3(.0024,.002,.0036)+.021*mix(uInks[1],uInks[2],.5);
  return mix(air,c,exp(-r/uHazeDistance));
}
`

const boxes=new Set(['gateposts'])

export const engrave:MaterialFactory = ctx => {
  const name=ctx.object.name
  const side=boxes.has(name) || name.startsWith('cut-') ? BackSide : name==='picks' ? DoubleSide : FrontSide
  return {...plain(ctx),side,surface:onyx}
}
