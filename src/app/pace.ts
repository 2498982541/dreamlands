// Without vertical sync the intervals alternate, 9 26 9 26, while the pictures reach the screen
// evenly. The world moves on by the mean of the last ones. What that leaves over, early or late,
// is carried into the next steps, so its clock never strays from the real one.
export function pace() {
  const last:number[]=[]
  let behind=0
  return (interval:number)=>{
    behind+=interval
    // After a pause or a hitch the picture jumps anyway.
    if (!interval || interval>100) last.length=0
    else last.push(interval)
    if (last.length>4) last.shift()
    const mean=last.length ? last.reduce((sum,t)=>sum+t,0)/last.length : behind
    const step=Math.max(0,mean+(behind-mean)*.1)
    behind-=step
    return step
  }
}
