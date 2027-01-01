export const turns=12, pitch=11.4, radius=7, outer=9.3, inner=4.8

// A short level landing reaches inside the overhang of the previous turn.
// It is the first point where the walker can see all the way back up.
export const rest=6
export const level=(k:number)=>-.19*(k-Math.max(0,Math.min(4,k-30)))
export const reach=(k:number)=>Math.sin(Math.PI*k/64)**4
export const edge=(k:number)=>inner-1.39*reach(k)
