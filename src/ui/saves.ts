import { activeSlot, erase, load, selectSlot, slots, type SaveState, type Settings } from '../core/save.ts'
import { places, words, type Language } from './world.ts'

function description(state:SaveState,lang:Language) {
  const t=words[lang]
  const place=places.get(state.place??[...state.visited].at(-1)!)
  const name=place&&place.id!=='bronze-gate'?place[lang]:t[state.frame]
  const minutes=Math.floor((state.travel?.motion?.time??0)/60)
  const time=Math.floor(minutes/60)+':'+String(minutes%60).padStart(2,'0')
  const date=state.savedAt?new Date(state.savedAt).toLocaleDateString(lang==='zh'?'zh-CN':'en-GB'):'—'
  return '<strong>'+name+'</strong><time>'+time+'</time><time>'+date+'</time><em>'+state.visited.size+' '+t.seen+'</em>'
}

export function savedDreams(menu:HTMLElement,settings:Settings,resume:()=>void,back:()=>void) {
  const lang=settings.language,t=words[lang],active=activeSlot()
  const list=document.createElement('div')
  list.className='slots'
  menu.append(list)
  function draw(focus:number,confirm=-1) {
    list.replaceChildren()
    for(const slot of slots) {
      const state=load(slot)
      const row=document.createElement('div')
      row.dataset.slot=String(slot)
      row.innerHTML='<b>0'+(slot+1)+'</b>'
      list.append(row)
      const button=(action:'start'|'load'|'resume'|'delete'|'confirm'|'cancel',run:()=>void)=>{
        const b=document.createElement('button')
        b.dataset.action=action
        b.textContent=t[action]
        b.onclick=run
        row.append(b)
        return b
      }
      if(state) {
        row.innerHTML+=description(state,lang)
        if(confirm===slot) {
          button('cancel',()=>draw(slot)).focus()
          button('confirm',()=>{
            erase(slot)
            if(slot===active) selectSlot(slots.find(i=>load(i))??0,false,settings)
            else draw(slot)
          })
          continue
        }
        if(slot===active) button('resume',resume)
        else button('load',()=>selectSlot(slot,true,settings))
        button('delete',()=>draw(slot,slot))
      } else button('start',()=>selectSlot(slot,true,settings))
      if(slot===focus) row.querySelector('button')!.focus()
    }
  }
  draw(active)
  const close=document.createElement('button')
  close.dataset.action='back'
  close.textContent=t.back
  close.onclick=back
  menu.append(close)
}
