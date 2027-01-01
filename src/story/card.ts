import './story.css'

const fade=900

// The black leaf between two chapters. It also covers the first loading, so it shows through a hidden page.
export function card(head:string,title:string,line:string,shut=false) {
  const el=document.createElement('div')
  el.id='card'
  el.innerHTML='<b>'+head+'</b><h2>'+title+'</h2><p>'+line+'</p>'
  document.body.append(el)
  if(!shut) el.animate([{opacity:0},{opacity:1}],fade)
  const since=performance.now()
  return {
    get seconds() { return (performance.now()-since)/1000 },
    get shut() { return shut || performance.now()-since>fade },
    lift() {
      el.animate([{opacity:1},{opacity:0}],{duration:1400,fill:'forwards'}).onfinish=()=>el.remove()
    },
  }
}
