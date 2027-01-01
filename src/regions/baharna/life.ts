import type { Group } from '../../life/data.ts'
import { level, quay } from './plan.ts'

export function population():Group[] {
  const people:Group[]=[
    {kind:'zebra',action:'stand',path:[[-83,quay,126]],yaw:-1.12},
    {kind:'zebra',action:'stand',path:[[-81,quay,130]],yaw:-1.9},
    {kind:'merchant',action:'talk',path:[[-85,quay,128]],yaw:2},
    {kind:'sailor',action:'stand',path:[[-84,quay,127.5]],yaw:-.96},
    {kind:'merchant',action:'talk',path:[[36,level(2),61]],yaw:1.17},
    {kind:'sailor',action:'stand',path:[[37,level(2),61.4]],yaw:-1.71},
    {kind:'merchant',action:'talk',path:[[54,level(2),60]],yaw:1.7},
    {kind:'gardener',action:'sweep',path:[[-20.86,level(5),-62]],yaw:.4,awake:[6,19]},
    {kind:'sailor',action:'walk',path:[[-18,quay,128],[23,quay,129],[88,quay,132],[63,quay,138],[14,quay,137]],count:11},
    {kind:'merchant',action:'walk',path:[[-85,quay,139],[-54,quay,140],[-55,quay,133]],count:5,awake:[6,22]},
  ]
  for(let i=1;i<=6;i++) {
    const z=124-i*40,y=level(i)
    people.push({kind:'woman-with-jar',action:'walk',path:[[-56,y,z],[77,y,z],[54,y,z-2],[-41,y,z-2]],count:5,awake:[5,21]})
    people.push({kind:'sailor',action:'walk',path:[[-52,y,z+1],[90,y,z+1],[51,y,z+3],[-35,y,z+2]],count:4})
  }
  return people
}
