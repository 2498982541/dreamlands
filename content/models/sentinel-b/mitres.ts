import { Vector3 } from 'three'
import type { Stone } from './stone.ts'

export const crownX=46, crownZ=23
const tau=Math.PI*2
const ribs=30

// Join the open circles left by the surface net to the turned bands.
export function mitres({vertices, indices}:Stone) {
  for(const x of [-crownX,crownX]){
    const rim=new Set<number>()
    for(let i=0;i<indices.length;i+=3){
      const tri=indices.slice(i,i+3)
      for(let k=0;k<3;k++){
        const a=tri[k],b=tri[(k+1)%3]
        if(vertices[a].y<598 || vertices[b].y<598 || Math.abs(vertices[a].x-x)>44)continue
        if(!rim.delete(b*1e6+a))rim.add(a*1e6+b)
      }
    }
    const angles=new Map<number,number>()
    for(const edge of rim){
      const i=Math.floor(edge/1e6), p=vertices[i]
      if(p.y>599 && vertices[edge%1e6].y>599) angles.set(i,(Math.atan2(p.x-x,p.z-crownZ)+tau)%tau)
    }
    console.log('rim',angles.size)
    let last=[...angles].sort((a,b)=>a[1]-b[1])
    function ring(y:number,r:number,fluting=0){
      const row:[number,number][]=[]
      const count=ribs*(fluting?5:2)
      for(let i=0;i<count;i++){
        const a=fluting?(Math.floor(i/5)+[0,.13,.35,.65,.87][i%5])*tau/ribs:i*tau/count
        const radius=r-fluting*[1,.13,0,0,.13][i%5]
        row.push([vertices.push(new Vector3(x+radius*Math.sin(a),y,crownZ+radius*Math.cos(a)))-1,a])
      }
      let j=0,k=0
      while(j<last.length || k<count){
        const lo=last[j%last.length][0],hi=row[k%count][0]
        if(k===count || (j<last.length && (last[j+1]?.[1]??tau)<=(row[k+1]?.[1]??tau))){
          indices.push(lo,last[++j%last.length][0],hi)
        }else indices.push(lo,row[++k%count][0],hi)
      }
      last=row
    }
    ring(602,41)
    ring(602.4,44)
    ring(603.5,45)
    ring(608.2,45)
    ring(609.2,44.1)
    ring(609.5,42)
    ring(617,41.7)
    ring(617.4,43.6)
    ring(618.4,44.2)
    ring(623,44)
    ring(624.1,43)
    ring(624.5,40.8)
    for(let i=0;i<=17;i++){
      const t=1-(1-i/17)**1.5
      ring(625+106*t,40-12*t-24*t*t,2.1-1.52*t)
    }
    const tip=vertices.push(new Vector3(x,733,crownZ))-1
    last.forEach(([i],j)=>indices.push(i,last[(j+1)%last.length][0],tip))
  }
}
