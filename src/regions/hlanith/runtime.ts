import { live } from '../_kit-west/live.ts'
import { distances } from '../_kit-oukranos/live.ts'
export const attach=live([
  {kind:'merchant',action:'talk',path:[[10,8.14,12.7]],yaw:-1.58},
  {kind:'merchant',action:'stand',path:[[7,8.14,12.7]],yaw:1.55},
  {kind:'woman-with-jar',action:'walk',path:[[3,8.14,-22],[-3,8.14,-27],[-2,8.14,25],[1,8.14,46],[3,8.14,13]]},
  {kind:'sailor',action:'carry',path:[[2,1.27,109],[4,1.27,115],[6,1.27,126],[15,1.27,126],[9,1.27,123],[6,1.27,115]]},
  {kind:'merchant',action:'talk',count:3,path:[[-16,1.27,124]]},
  {kind:'gull',action:'glide',count:4,path:[[20,13,145],[50,21,85],[-30,19,82],[-55,12,135]]},
],async rt=>{
  return distances(rt,444,{'foliage-birch':340,'pile-oak':350})
})
