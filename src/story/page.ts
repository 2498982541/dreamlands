import { chapters, type Chapter } from './chapters.ts'
import { progress, upcoming } from './progress.ts'

// Finished chapters may be played again, and the next one is marked.
export function chapterPage(menu:HTMLElement,language:'zh'|'en',pick:(c:Chapter)=>void) {
  const p=progress(), next=upcoming(p), i=language==='zh' ? 0 : 1
  const list=document.createElement('div')
  list.className='chapters'
  menu.append(list)
  for(const [n,c] of chapters.entries()) {
    const b=document.createElement('button')
    b.dataset.chapter=c.id
    b.innerHTML='<b>'+(n+1)+'</b>'+c.title[i]
    b.disabled=c!==next && !p.done.includes(c.id)
    if(c===next) b.className='next'
    b.onclick=()=>pick(c)
    list.append(b)
  }
}
