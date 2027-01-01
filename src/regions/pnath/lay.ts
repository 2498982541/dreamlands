export const patches=Array.from({length:19*19},(_,i)=>[(i%19-9)*6,(Math.floor(i/19)-11)*6,(i%4)*Math.PI*.5] as const)
