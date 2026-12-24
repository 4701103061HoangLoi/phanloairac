export class Game {
  phase = 'playing'
  turns = []
  correct = 0

  get score() {
    return this.correct * 10
  }

  pause() {
    if (this.phase === 'playing') this.phase = 'paused'
  }

  resume() {
    if (this.phase === 'paused') this.phase = 'playing'
  }

  finish() {
    this.phase = 'finished'
  }

  record(event) {
    if (this.phase !== 'playing' || event.trackId <= (this.turns.at(-1)?.trackId ?? 0)) return false
    this.turns.push({...event, timestamp: new Date().toISOString()})
    if (event.correct) this.correct++
    return true
  }
}
