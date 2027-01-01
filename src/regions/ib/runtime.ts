import { Vector3 } from 'three'
import type { Attach } from '../../core/site.ts'
import { figure, hewn } from '../sarnath/hewn.ts'
import { shore } from '../sarnath/shore.ts'

// Grey-green, older than men, and the lake has stood over it.
export const attach:Attach=async rt=>{
  const [land,stones]=await Promise.all([shore(rt,124),
    figure(rt,'worn-stones',hewn({tint:[.165,.198,.148],share:.85,still:1.9,moss:.8,scale:1.7}),new Vector3(-6,0,1),[26,80])])
  return ()=>{ stones.release(); land() }
}
