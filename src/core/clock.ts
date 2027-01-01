const month = 28 * 24

export class DreamClock {
  hours: number
  constructor(hours = 8) { this.hours = hours }

  get hour() { return this.hours % 24 }
  get phase() { return (this.hours % month) / month } // 0 new, 0.5 full

  step(seconds: number) { this.hours += seconds / 120 }

  wait(until: 'dusk' | 'fullMoon' | 'dawn') {
    const period = until === 'fullMoon' ? month : 24
    const target = { dusk: 18, fullMoon: month / 2, dawn: 6 }[until]
    this.hours = target + (Math.floor((this.hours - target) / period) + 1) * period
  }
}
