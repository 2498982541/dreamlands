import type { Attach } from '../../core/site.ts'
import { groundCover } from '../../flora/cover.ts'
import { attachGarden } from '../../render/extensions/flora.ts'
import { butterflies } from '../../life/butterflies.ts'
import { attachLife } from '../../life/index.ts'
import { residents, type Group } from '../../life/data.ts'
import { fields } from './land.ts'

function procession() {
  const groups:Group[]=[
    {kind:'merchant',action:'talk',path:[[33.56,.01,.18]],yaw:.2},
    {kind:'priest',action:'stand',path:[[35,.01,0]]},
    {kind:'camel-driver',action:'talk',path:[[36.26,.01,.28]],yaw:-.22},
    {kind:'child',action:'stand',path:[[34.24,.01,-.66]]},
    {kind:'woman-with-jar',action:'carry',path:[[36,.01,-2],[31,.01,-4],[31,.01,-2]],phase:.33},
    {kind:'gardener',action:'sweep',path:[[38,.01,-2.42]]},
    {kind:'noblewoman',action:'stand',path:[[32.35,.01,-1.4]]},
    {kind:'sailor',action:'stand',path:[[37.56,.01,-.42]]},
    {kind:'zebra',action:'stand',path:[[-32.55,.01,.11]],yaw:1.02},
    {kind:'camel',action:'stand',path:[[-29.53,.01,-.13]],yaw:-1.07},
    {kind:'cat-black',action:'watch',path:[[-31.61,.01,1.35]],yaw:.29},
    {kind:'cat-white',action:'sit',path:[[-30.94,.01,1.15]],yaw:-.35},
    {kind:'cat-grey',action:'walk',path:[[-28,.01,2],[-34,.01,2],[-34,.01,-3],[-28,.01,-3]]},
    {kind:'raven',action:'perch',path:[[-32,.01,1.6]]},
    {kind:'gull',action:'glide',count:16,path:[[-8,5,-9],[4,6,-10],[26,7,-25],[9,8,-31]]},
    {kind:'raven',action:'flap',count:12,path:[[91,3,-9],[98,4,-27],[94,3,-37]]},
  ]
  for (let i=0;i<212;i++) {
    const j=i%18, k=Math.floor(i/18)
    const path=[[23.6+j*1.34+Math.sin(i*7)*.31,.01,-6-k*2.46+.53*Math.sin(i*35)]] as const
    if (i>=132) groups.push({kind:'priest',action:'bow',hour:8,phase:0,path})
    else groups.push({kind:residents[i%8],action:i%3 ? 'stand' : 'talk',yaw:.83*Math.sin(i*1.53),path})
  }
  return groups
}

export const attach:Attach=async rt=>{
  attachGarden(rt)
  const eye=rt.site.views[Number(new URLSearchParams(location.search).get('view'))].eye
  const releases=await Promise.all([
    groundCover(rt.gpu,rt.root,rt.site,fields,[],eye,'surface'),
    butterflies(rt,[[1,.99,4.2],[-.54,.81,4.7],[1.65,.66,5.9],[1.29,.89,6.1],[-3,.85,3.25]]),
    attachLife(rt,procession()),
  ])
  return ()=>{for (const release of releases) release()}
}
