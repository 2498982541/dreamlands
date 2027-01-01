// Two RGBA texels hold XYZ16 and an octahedral normal. The clip sheets
// are paged on whole poses so the loader never uploads over one MB.
export const flyFrames=16, restFrames=4, frames=flyFrames+restFrames
export const pageSize=6250
export const plumage='rime'
// Larger than an elephant: 4.7 m at the withers, 21 m from wing to wing. The
// rider's feet hang this far above the ground it stands on.
export const seat=4.2
export const bulk={radius:1.35,height:6.4}
// On the ground: half the length of its trunk and the room a walker leaves around it.
export const flank={half:2.1,radius:2.2}
