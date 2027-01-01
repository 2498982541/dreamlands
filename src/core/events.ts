import type { DreamClock } from './clock.ts'

export interface Events {
  visit: { place: string; first: true }
  tick: { seconds: number; clock: DreamClock }
  event: { site: string; name: string }
  footstep: { ground:string; strength:number }
  sound: { site: string; name: string; gain?: number } // 1 beside the listener
}

export class EventBus {
  private listeners: { [K in keyof Events]: Set<(value: Events[K]) => void> } = {
    visit: new Set(), tick: new Set(), event: new Set(), footstep: new Set(), sound: new Set(),
  }

  on<K extends keyof Events>(type: K, listen: (value: Events[K]) => void) {
    const listeners = this.listeners[type]
    listeners.add(listen)
    return () => { listeners.delete(listen) }
  }

  emit<K extends keyof Events>(type: K, value: Events[K]) {
    this.listeners[type].forEach(listen => listen(value))
  }
}
