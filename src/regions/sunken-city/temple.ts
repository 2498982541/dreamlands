import { columns, tau } from './plan.ts'
import { basalt, black, box, chalk, drum, gold, hoop, oval, patina, rod, sheet, sides, slate,
  stone, turn, vault, Work } from './stone.ts'

export function templeSteps() {
  const w=new Work()
  for(let i=0;i<10;i++) {
    const r=18.6-.46*i, h=(i+1)*.18
    w.add(drum(r,-.24+i*.02,h,72),i===9?chalk:stone)
  }
  for(const r of [2.6,3,6,6.8,10,11.5,13.9]) w.add(hoop(r,1.807,r===6?.45:.15,.025,72),r===6?slate:gold)
  w.add(drum(2.28,1.81,1.98,48),slate)
  w.add(drum(2,1.98,2.16,48),gold)
  w.add(drum(1.8,2.16,2.34,48),patina)
  for(const piece of w.pieces) piece.translate(0,.103,0)
  return w
}

export function pillar(near:boolean) {
  const w=new Work(),n=near?24:12
  w.add(box(0,0,0,2.17,.36,2.17),stone)
  w.add(turn([[.35,1.03],[.6,1.03],[.78,.85],[1,.85],[1.2,.73],[9.66,.62],
    [9.88,.73],[10.3,.77],[10.69,.92],[11,1.16],[11.54,1.21]],n),chalk)
  w.add(box(0,11.44,0,2.73,.36,2.73),stone)
  for(const y of [.83,1.34,9.72,10.1]) w.add(drum(y<1||y>10?.88:.77,y,y+.12,n),gold)
  if(near) for(let i=0;i<12;i++) {
    const a=tau*i/12
    w.add(rod([0,1.52,.68],[0,9.68,.57],.1,.092,5).rotateY(a),stone)
    w.add(turn([[9.95,.07,.04,.78],[10.6,.27,.13,.91],[11.29,.21,.22,1.12],
      [11.43,.03,.08,1.36]],8).rotateY(a),patina)
    w.add(oval(0,11.25,1.28,.115,.12,.125,6).rotateY(a),gold)
  }
  w.solids.push(box(0,0,0,2.14,.67,2.14),drum(.79,.65,11.8,12))
  return w
}

export function canopy() {
  const w=new Work()
  const n=columns*4
  w.add(hoop(14.23,13.6,2.76,.68,n),stone)
  w.add(hoop(14.42,14.25,3,.26,n),gold)
  w.add(hoop(13.96,14.5,2.32,1.47,n),patina)
  w.add(hoop(14.36,15.95,2.94,.37,n),chalk)
  w.add(hoop(14.14,16.32,2.32,.26,n),gold)
  const dome=(r:number,y:number,d:number)=>sheet(n,14,(i,j)=>{
    const a=tau*i/n,b=1.393*j/14
    return [r*Math.cos(b)*Math.sin(a),y+d*Math.sin(b),r*Math.cos(b)*Math.cos(a)]
  })
  const shell=dome(13.68,16.5,10.6)
  w.add(shell,0x55979c,true)
  w.add(dome(11.73,15.8,10.1),0x4d6f75)
  w.add(hoop(2.6,25.64,.56,1.67,48),gold)
  w.add(hoop(2.87,27.22,.85,.35,48),chalk)
  w.add(hoop(2.33,27.5,.32,.74,48),patina)
  w.add(hoop(2.55,28.21,.57,.24,48),gold)
  for(const r of [4,7.8,11]) {
    const y=15.8+10.1*Math.sqrt(1-(r/11.73)**2)
    w.add(hoop(r+.25,y-.34,.41,.5,n),gold)
  }
  for(let i=0;i<columns;i++) {
    const a=i*tau/columns
    const pos=(i+.5)*tau/columns
    for(const side of sides) {
      const r=side>0?13.68:11.73,h=side>0?10.6:10.1
      const rib=sheet(6,18,(k,j)=>{
        const b=1.4*j/18, theta=k*tau/6
        const l=r*Math.cos(b)+.21*Math.cos(theta)*Math.cos(b)
        return [.17*Math.sin(theta),(side>0?16.49:15.8)+h*Math.sin(b)+.21*Math.cos(theta)*Math.sin(b),l]
      })
      w.add(rib.rotateY(pos),side===1?0xcfb680:chalk)
    }
    w.add(oval(0,14.97,13.95,.55,.56,.18).rotateY(a),gold)
    w.add(oval(0,14.97,14.03,.37,.39,.21).rotateY(a),slate)
    w.add(vault(2.27,2.61,.45,1.12).translate(0,10.6,12.45).rotateY(a),stone)
    w.add(vault(2.32,2.61,.14,1.29).translate(0,10.6,12.45).rotateY(a),gold)
    w.add(turn([[15.55,.55,.48,11.6],[18.5,.21,.25,10.96],[19.4,.08,.09,10.52]],8).rotateY(pos),chalk)
  }
  return w
}

// The human head faces along the paws. The swept crest and the long ears
// continue the lines of the mane, like a second creature under the headdress.
export function sphinx(near:boolean) {
  const w=new Work(),n=near?16:8
  w.add(box(0,-.32,0,4,1,7.6),basalt)
  w.add(box(0,.68,0,3.74,1.38,7.21),stone)
  w.add(box(0,2.04,0,3.95,.31,7.49),chalk)
  w.add(box(0,2.34,0,3.63,.21,7.15),gold)
  w.solids.push(box(0,-.2,0,4,2.74,7.6))
  w.add(oval(0,3.5,-.68,1.14,1.06,2.74,n),slate)
  w.add(turn([[2.55,.68,.68,1],[3.3,1.09,1.19,1.1],[4.45,1.22,1.17,.94],
    [5.2,1.03,.99,.91],[5.9,.58,.72,1.05],[6.65,.56,.54,.89]],n),stone)
  w.add(turn([[4.5,1.31,1.53,.5],[5.24,1.27,1.34,.51],[6.54,1.06,1.11,.63],
    [7.59,1.01,1.07,.55],[8.07,.69,.92,.21],[8.47,.26,.76,-.56],[8.71,.04,.08,-1.64]],n),slate)
  w.add(turn([[5.72,.22,.27,1.93],[5.85,.43,.45,1.77],[6.22,.59,.58,1.63],
    [6.65,.77,.71,1.57],[7.04,.76,.67,1.6],[7.5,.79,.65,1.5],[7.8,.38,.32,1.25]],n),0xb5a686)
  w.add(turn([[6.4,.14,.22,2.28],[6.52,.17,.21,2.32],[7.03,.075,.14,2.18]],8),chalk)
  w.add(oval(0,6.16,2.22,.29,.052,.065,8),basalt)
  w.add(oval(0,6.1,2.2,.237,.049,.08,8),stone)
  w.add(turn([[7.24,.91,.95,1.4],[7.41,1.02,.99,1.33],[7.55,.94,1,1.17]],n),gold)
  w.add(oval(0,7.42,2.35,.14,.31,.1,8),patina)
  for(const s of sides) {
    w.add(oval(s*.93,3.46,-1.81,.81,1.12,1.48,n),stone)
    w.add(oval(s*1.06,2.89,-1,.62,.41,1.15,n),stone)
    w.add(oval(s*.88,3.94,.76,.61,1.32,1,n),stone)
    w.add(rod([s*.88,3.44,1.14],[s*1,2.93,2.98],.47,.34,n),stone)
    w.add(oval(s*1,2.9,3.19,.56,.46,.62,n),stone)
    w.add(turn([[4.7,.22,.22,1.1,s*1.19],[5.51,.5,.4,1.28,s*1.11],
      [6.7,.27,.34,1.23,s*.85],[7.43,.25,.54,1.26,s*.81]],n),patina)
    w.add(oval(s*.77,6.26,1.66,.115,.64,.21,8),gold)
    w.add(oval(0,0,0,.31,.082,.078,n).rotateZ(.18*s).rotateY(s*.45).translate(s*.36,6.8,2.182),black)
    w.add(rod([s*.085,6.91,2.24],[s*.7,7.06,1.98],.097,.058,8),chalk)
    if(near) {
      for(let j=-1;j<=1;j++) w.add(oval(s+j*.29,2.8,3.62,.18,.28,.27,8),chalk)
      for(let j=0;j<6;j++) {
        w.add(rod([s*(.84+.08*j),5.1,1.58-j*.22],[s*.93,7.33,1.6-j*.14],.07,.036,5),gold)
        w.add(rod([s*1.36,4.29,.81-j*.06],[s*1.07,5.28,1.36-j*.15],.15,.12,6),slate)
      }
      w.add(rod([s*.06,6.72,2.29],[s*.61,6.8,2.05],.034,.04,5),gold)
      for(let i=-2;i<=2;i++) w.add(oval(s*1.86,1.41,i*1.3,.12,.47,.31,8),slate)
    }
  }
  w.add(hoop(1.08,4.72,.16,.21,n).translate(0,0,1.12),gold)
  return w
}
