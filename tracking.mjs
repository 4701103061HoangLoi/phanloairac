import defaults from './config/tracking.mjs'

// Ray casting, tính cả điểm trên đường biên như roi.inside.
export function inside(polygon, {x, y}) {
  let hit = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [a, b] = polygon[j], [c, d] = polygon[i]
    if ((x-a)*(d-b) === (y-b)*(c-a) &&
        (x-a)*(x-c) <= 0 && (y-b)*(y-d) <= 0) return true
    if ((b > y) !== (d > y) && x < a + (y-b)*(c-a)/(d-b)) hit = !hit
  }
  return hit
}

export class Tracker {
  constructor(bins, height, config = defaults) {
    this.bins = bins
    this.height = height
    this.config = config
    this.nextId = 1
    this.track = null
  }

  // Mỗi lần gọi tương ứng một khung hình mới, kể cả khi YOLO không thấy vật.
  update(boxes, time) {
    const cfg = this.config
    let t = this.track
    if (t && time <= t.last.time) return
    if (t && time - t.last.time > cfg.timeoutMs) this.track = t = null
    if (t) {
      t.box = null
      if (t.state === 'BIN_DETECTED') t.state = 'RESULT'
    }

    let match, best = Infinity
    for (const box of boxes) {
      const [left, top, right, bottom] = box.rect
      const x = (left + right)/2, cy = (top + bottom)/2
      const distance = t ? Math.hypot(x-t.last.x, cy-t.last.cy) : -box.score
      if (distance > cfg.maxDistance*this.height || distance >= best) continue
      best = distance
      match = {box, time, x, cy, y: cfg.point === 'bottom-center' ? bottom : cy}
    }
    if (!match) return
    if (!t) {
      this.track = t = {id: this.nextId++, state: 'DETECTED', history: [], hits: 0}
    }
    const prev = t.last
    t.last = match
    t.box = match.box
    t.history.push(match)
    if (t.history.length > 30) t.history.shift()
    if (t.state === 'RESULT') return

    const votes = new Map()
    for (const {box} of t.history) votes.set(box.label, (votes.get(box.label) || 0) + box.score)
    t.label = [...votes].sort((a,b) => b[1]-a[1])[0][0]
    const same = t.history.filter(p => p.box.label === t.label)
    t.confidence = votes.get(t.label)/same.length
    if (!prev) return

    const recent = t.history.filter(p => time-p.time <= cfg.motionWindowMs)
    const first = recent[0]
    const drop = (match.y-first.y)/this.height
    const steps = recent.filter((p,i) => i && p.y > recent[i-1].y).length
    const falling = steps >= cfg.minDownSteps && drop >= cfg.minDrop &&
      drop*1000 >= cfg.minSpeed*(time-first.time) && match.y >= prev.y
    t.state = falling ? 'FALLING' : 'DETECTED'

    const bin = this.bins.find(b => inside(b.polygon, match))
    if (!bin || t.pending !== bin.id || match.y < prev.y) {
      t.pending = null
      t.hits = 0
    }
    if (!bin) return
    if (!t.pending) {
      // Phải đi từ ngoài vào theo hướng xuống, không kích hoạt khi xuất hiện sẵn trong vùng.
      if (inside(bin.polygon, prev) || match.y <= prev.y ||
          match.y-prev.y < Math.abs(match.x-prev.x)) return
      t.pending = bin.id
      t.entered = time
    }
    t.hits++
    if (time-t.entered > cfg.motionWindowMs) {
      t.pending = null
      t.hits = 0
      return
    }
    if (t.hits < cfg.confirmFrames || !falling) return
    t.state = 'BIN_DETECTED'
    t.bin = bin.id
    return {trackId: t.id, label: t.label, confidence: t.confidence, binId: bin.id,
            correct: cfg.mapping[t.label] === bin.id}
  }
}
