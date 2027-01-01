import type { Vec3, FrameId } from '../core/frames.ts'
import { mapped } from '../core/coordinates.ts'
import { damaged, slotKey, writing } from '../core/save.ts'
import type { Point, Sheet } from './world.ts'

export interface Journey {
  tracks: Partial<Record<Sheet, number[]>>
  inked: Partial<Record<Sheet, number>>
  links: Partial<Record<Sheet, string>>
  away: Record<string,number>
  lessons: Record<string,number>
  ridden: string[]
  ways: string[]
}
const chartKey=()=>slotKey(undefined,'dreamlands-chart')
export function centre(id:number):Point {
  return [(id%256-64)/96,((id>>8)-64)/69]
}
// A damaged book is begun again, and so is the book of a damaged save.
function stored():Partial<Journey> {
  const text=localStorage.getItem(chartKey())
  if(!text || !localStorage.getItem(slotKey()) || damaged) return {}
  try {
    return JSON.parse(text)
  } catch(error) {
    if(!(error instanceof SyntaxError)) throw error
    console.warn(error)
    return {}
  }
}
export function discovery() {
  const book:Journey={tracks:{},links:{},inked:{},away:{},lessons:{},ridden:[],ways:[],...stored()}
  const cells=new Map<Sheet,Set<number>>()
  let last=-1,current:Sheet
  function track(frame:FrameId,zone:string,point:Vec3,route?:string) {
    const sheet=frame==='surface'&&(zone==='clouds'||zone==='seabed')?zone:frame
    const [w,h]=frame==='underworld'?mapped.underworld:mapped.surface
    const id=Math.round((.5+point[0]/w)*96)+64+256*(64+Math.round((.5+point[2]/h)*69))
    if(id===last&&sheet===current) return
    last=id
    current=sheet
    const trail=book.tracks[sheet]??=[]
    let known=cells.get(sheet)
    if(!known) {
      known=new Set(trail)
      cells.set(sheet,known)
      book.links[sheet]??=route??''
    }
    if(!known.has(id)) {
      known.add(id)
      trail.push(id)
    }
  }
  return {book,track,get cell(){return last},get sheet(){return current},save(){if(writing) localStorage.setItem(chartKey(),JSON.stringify(book))}}
}
