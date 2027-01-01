import type { BakeContext } from '../../core/site.ts'
import { at, pose, Relief, repeat } from './relief.ts'
import { brink, foot } from './plan.ts'

export const ropeZ=brink+2.6
export const rung=.36
export function ladder(ctx:BakeContext,upper:boolean) {
  const s=new Relief(),bar=new Relief(),z=upper?ropeZ:foot
  const start=upper?-432:0, end=upper?0:432
  for(const sign of [-1,1]){
    const x=sign*.445
    s.tube([[x,.0,0],[x,12*rung,0]],.046,9)
    bar.tube([[x,-.103,0],[x,-.085,0],[x,.024,0],[x,.087,0],[x,.125,0]],
      [.047,.067,.087,.076,.046],8)
  }
  bar.tube([[-.562,0,0],[-.538,0,0],[.533,0,0],[.562,0,0]],[.03,.048,.048,.032],9)
  const rails=[],rungs=[]
  for(let i=start;i<end;i++){
    if(!(i%12)) rails.push(pose(0,i*rung,z))
    rungs.push(pose(0,(i+.62)*rung,z,.012*Math.sin(i*3)))
  }
  repeat(ctx,'rungs-ash',bar,rungs,24)
  repeat(ctx,'rope-hemp',s,rails,36)
  if(!upper) return
  const tie=new Relief()
  for(const side of [-1,1]){
    tie.tube([[side*.445,0,z],[side*.56,.37,z-.27],[side*.78,.59,z-.98],
      [side*1.7,.82,brink-.49],[side*2,.72,brink-1.09]],.058,9,1,2)
    tie.rock(6+side,16,.82,1.64,.69,at(side*2,.05,brink-1.13))
    tie.turn([[.64,.82],[.76,.84],[.87,.79]],13,1,at(side*2,0,brink-1.13))
  }
  tie.emit(ctx,'rope-anchors')
}
