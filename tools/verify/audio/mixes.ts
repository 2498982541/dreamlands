import assert from 'node:assert/strict'
import { browserCheck } from '../browser.ts'
import type { listen } from './stage.ts'

// The busiest places, everything at once and at the levels of a new game.
const places=['ulthar','inganok','celephais','dylath-leen','leng','kadath','nameless-rock','xura','moon-fungi','basalt-pillars']
const wanted=process.argv.slice(2)
await browserCheck(async(page,url)=>{
  await page.goto(url+'ui.html?audio')
  const rows=[]
  for(const place of wanted.length?wanted:places) {
    const row:Awaited<ReturnType<typeof listen>>=await page.evaluate(async place=>{
      const path='/tools/verify/audio/stage.ts'
      return (await import(path)).listen(place)
    },place)
    console.log(row)
    rows.push(row)
  }
  for(const {place,worstThreeSeconds,loudest} of rows) {
    assert.ok(worstThreeSeconds>=12,place+' drowns the narrator')
    assert.ok(loudest<=-18,place+' is too loud')
  }
})
