import { rim, view } from '../_kit-rim/plan.ts'
import { mix, smooth } from '../../terrain/field.ts'

export const hills=[
  [-28,-8,23,16,12],[29,-36,33,25,20],[37,42,22,18,8],[-72,39,29,24,18],
  [-60,-78,55,31,30],[48,-104,42,36,39],[109,-24,34,51,29],[-123,-18,35,52,31],
  [-23,109,48,41,19],[93,99,43,29,35],
]
export const site=rim('unknown-lands',310,'architecture-paper-chalk',245,
  {bounds:[-238,-238,238,238],feather:4,priority:18,sample(x,z,base) {
    // The sheet has no border: it runs out into the land in tongues.
    const a=Math.atan2(x,z), r=Math.hypot(x,z)+17*Math.sin(3*a+1)+12*Math.sin(7*a)+7*Math.sin(13*a+2)
    // A level way comes in from the south as far as the leaf of paper.
    const share=smooth((200-r)/92), lane=Math.hypot(x,z-Math.max(-14,Math.min(42,z)))
    const calm=Math.min(smooth((lane-4)/26),smooth((Math.hypot(x,z)-13)/24))
    // One great drift lies up against the first rib, its tail with the wind. It can be climbed.
    const near=Math.min(1,Math.max(0,(18.5-Math.hypot((x+26)*(x<-26 ? .45 : 1),(z+8)*(z<-8 ? .55 : 1)))/17)), drift=.8*near+.2*smooth(near)
    // The wind comes out of the north-west. Low swells, and on them the crests it has cut.
    const u=.42*x+.91*z, v=.91*x-.42*z
    const swell=1.5*Math.sin(v/21+1.2*Math.sin(u/47))+1.1*Math.sin(u/33+v/61)
    const t=(v+2.7*Math.sin(u/14)+1.2*Math.sin(u/5.7+v/19))/8.3, row=Math.floor(t), f=t-row
    const broken=smooth(.5+1.4*Math.sin(u/11+2.4*row)), crest=(f<.24 ? f/.24 : (1-f)/.76)**1.4
    const height=mix((swell+.95*crest*broken)*calm,11.9,drift)
    const rib=Math.sin(.071*v+.6*Math.sin(.043*u))+.34*Math.sin(.19*u+.11*v)
    return {height:base+(height-base)*share,ground:rib>1.22 && crest*broken<.5 ? 'basalt' : 'snow',wetness:0,excluded:false}
  }},[
    view('margin',[0,2.2,69],[-18,5,-18]),
    view('contours',[48,129,140],[0,4,-14],63),
    view('fold',[1,2,2],[-28,6,-69]),
  ])

site.matter={'architecture-paper-chalk':'alabaster',folds:'strata',ribs:'basalt','debris-':'granite',page:'strata',skyline:'strata'}
site.climate={snow:.72,damp:.1,moss:0,dust:0}
