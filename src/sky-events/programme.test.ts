import { expect, test } from 'vitest'
import { rules, showing } from './programme.ts'

// A traveller who stays in one country, half a dream minute at a time.
function nights(x:number,z:number,days:number) {
  const seen:{name:string;begin:number}[]=[]
  for(let hours=9;hours<9+24*days;hours+=.05) {
    const s=showing(hours,[x,0,z])
    if(s && !seen.some(e=>e.name===s.name && e.begin===s.begin)) seen.push(s)
  }
  return seen
}

test('an hour of play holds one or two events, none twice in a night',()=>{
  for(const [x,,z] of [rules.rainbow.at,rules.rising.at,rules.moon.at]) {
    const seen=nights(x,z,200), hourly=seen.length/200*30/24
    expect(hourly).toBeGreaterThan(1)
    expect(hourly).toBeLessThan(2.3)
    const keys=seen.map(e=>e.name+Math.floor((e.begin-9)/24))
    expect(new Set(keys).size).toBe(keys.length)
  }
})

test('the night after the comet is empty, and only that one',()=>{
  const night=(name:string)=>nights(-1300,3646,200).filter(e=>e.name===name).map(e=>Math.floor(e.begin/24))
  const comets=night('comet'), holes=night('absence')
  expect(comets.length).toBeGreaterThan(10)
  expect(holes).toEqual(comets.map(n=>n+1).filter(n=>!comets.includes(n) && n<200))
})
