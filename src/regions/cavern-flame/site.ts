import type { SiteDef } from '../../core/site.ts'

export const site: SiteDef={
  id:'cavern-flame',scene:1,owns:{'cavern-flame':'pillar-of-flame'},frame:'threshold',zone:'ground',origin:[0,0,0],yaw:0,radius:46,
  realm:{ id:'carved',inks:[0xb08a62,0xffa040,0xffe0a0],paper:0xe0a468,shadowFloor:.03 },
  matter:{'':'granite',temple:['granite',['flagstones',1.5]],rock:[['strata',.8]],nasht:['wool','silk','plain','plain','plain','plain'],'kaman-thah':['wool','silk','plain','plain','plain','plain']},
  light:{ name:'The pillar',time:{mode:'fixed',hour:9},sky:false,sun:false,direct:0,ambient:0x60779b,horizon:0,hazeDistance:2450 },
  anchors:{ 'pillar-of-flame':{position:[0,0,0],landmark:'flame'} },
  views:[
    {name:'pillar',eye:[4,3,24],target:[-1,9,-4],fov:66},
    {name:'priests',eye:[.1,1.9,-4.4],target:[0,1.45,-9.4],fov:42},
  ],
  must:[
    {evidence:'geometry',name:'flame',text:'A pillar of flame from the floor to the vault'},
    {evidence:'geometry',name:'nasht',text:'The bearded priest Nasht with his pshent'},
    {evidence:'geometry',name:'kaman-thah',text:'The bearded priest Kaman-Thah with his pshent'},
  ],
}
