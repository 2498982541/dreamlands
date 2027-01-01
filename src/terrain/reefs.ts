// Moles, rocks and wrecks standing in the water as high as a hull. The colliders of a place
// arrive only when the traveller is near, the crew lays its course across the whole sea.
export const reefCell=8
export const reefKey=(x:number,z:number)=>Math.floor(z/reefCell)*8192+Math.floor(x/reefCell)
