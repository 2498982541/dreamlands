import docks from '../../content/world/harbours.json' with { type:'json' }
import hints from '../../content/ui/route-hints.json' with { type:'json' }
import type { Language } from './world.ts'

const lines=new Map(Object.entries(hints))
const ports=new Set(Object.keys(docks))
export function routeHint(id:string,language:Language) {
  return (lines.get(id)??(ports.has(id)?hints.harbour:undefined))?.[language==='zh'?0:1]??''
}
