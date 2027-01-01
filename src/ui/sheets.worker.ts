/// <reference lib="webworker" />
import { draw,ragPaper } from './engrave.ts'
import type { Sheet, ChartData } from './world.ts'

const send=(id:string,bitmap:ImageBitmap)=>postMessage({id,bitmap},[bitmap])
self.onmessage=({data}:{data:{id:string;sheet:Sheet;map:ChartData;args:[number,number,number,number,number]}})=>{
  const {id,sheet,map,args}=data
  send(id,draw(sheet,map,...args))
}
send('paper',ragPaper())
