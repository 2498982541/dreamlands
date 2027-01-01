import type { SiteDef } from '../../core/site.ts'

export const night = {
  realm:{id:'carved',inks:[0xfffbf5,0xf3f8ff,0xffffff],paper:0xbcbfc9,shadowFloor:.23},
  light:{name:'Grey sea',sky:true,sun:false,ambient:0xd6dcf0,direct:0,
    horizon:0xaeb8cd,hazeDistance:1000,time:{mode:'fixed',hour:14}},
  look:'dark', climate:{damp:.34,moss:.04,dust:.03,snow:0,soot:.12},
  matter:{'':['polishedOnyx','bronze','inlaidOnyx','plain',['polishedOnyx',.625],'onyx','basalt','oak','silk','trim'],
    'life-':'plain','foliage-':'plain','rock-':'strata','relief':'basalt'},
} satisfies Pick<SiteDef,'realm'|'light'|'look'|'climate'|'matter'>
