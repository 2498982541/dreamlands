// Metres at which small things stop being drawn. They are less than a pixel or two by then.
export const reach:Record<string,number>={bracket:80,flowers:70,barrel:80,crate:80,sacks:70,bench:80,tub:90,row:70,picket:120,post:190,
  cabbages:80,wool:80,loaves:60,apples:60,stall:260,cart:120,drystone:320,lantern:320,'shutter-blue':110,'shutter-green':110,'pots-2':220,'pots-3':220,'pots-4':220,'door-oak':220,'door-red':220,'door-green':220}
// The joinery and the houses that other towns have borrowed keep the colours of the valley.
export const borrowed=/^(window|door|shutter|pots|round|bracket|dormer|oriel|lantern|flowers|barrel|crate|sacks|bench|tub|picket|cart|stall|cabbages|wool|loaves|apples|gable|cottages-thatch|bridge-limestone)/
