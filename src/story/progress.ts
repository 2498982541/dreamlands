import { chapters } from './chapters.ts'

// Apart from every saved dream: which chapters are finished, and which is under way.
const key='dreamlands-story-progress'
export interface Progress { done:string[]; current?:string }

export function progress():Progress {
  return JSON.parse(localStorage.getItem(key)??'{"done":[]}')
}
export function keep(p:Progress) {
  localStorage.setItem(key,JSON.stringify(p))
}
export const upcoming=(p:Progress)=>chapters.find(c=>!p.done.includes(c.id))
