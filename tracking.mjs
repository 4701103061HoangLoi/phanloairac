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
  constructor(bins, height, config = defaults, width = height) {
    this.bins = bins
    this.height = height
    this.width = width
    this.config = config
    this.background = []
    this.rejected = new Set()
    this.startLine = Math.min(...bins.flatMap(b => b.polygon.map(p => p[1])))
    this.nextId = 1
    this.track = null
  }

  // Mỗi lần gọi tương ứng một khung hình mới, kể cả khi YOLO không thấy vật.
  update(boxes, time, inputWidth = this.width, inputHeight = this.height) {
    const cfg = this.config
    let t = this.track
    if (t && time <= t.last.time) return
    if (t && time - t.last.time > cfg.timeoutMs) this.track = t = null
    if (t) {
      t.box = null
      if (t.state === 'BIN_DETECTED') t.state = 'RESULT'
    }

    const f = cfg.filters
    const radius = cfg.stillRadius*this.height
    this.background = this.background.filter(p => time-p.time <= cfg.timeoutMs)
    this.rejected.clear()
    const prevPoint = t?.history.at(-2)
    const dt = prevPoint ? Math.min(2, (time-t.last.time)/(t.last.time-prevPoint.time)) : 0
    const dx = prevPoint ? (t.last.x-prevPoint.x)*dt : 0
    const dy = prevPoint ? (t.last.cy-prevPoint.cy)*dt : 0
    let match, best = Infinity
    // Đưa tọa độ YOLO về kích thước hiệu chỉnh ROI trước khi lọc và ghép track.
    const sx = this.width/inputWidth, sy = this.height/inputHeight
    for (const detection of boxes) {
      const [l, t0, r, b] = detection.rect
      const left = l*sx, top = t0*sy, right = r*sx, bottom = b*sy
      const box = {...detection, rect: [left, top, right, bottom]}
      const x = (left + right)/2, cy = (top + bottom)/2
      const y = cfg.point === 'bottom-center' ? bottom : cy
      const w = right-left, h = bottom-top
      const area = 100*w*h/(this.width*this.height)
      const zone = f.zone
      if (zone && (x < zone[0] || cy < zone[1] || x > zone[2] || cy > zone[3])) {
        this.rejected.add('ngoài vùng')
        continue
      }
      if (!Object.hasOwn(cfg.mapping, box.label) || box.score*100 < f[box.label]) {
        this.rejected.add('độ tin cậy thấp')
        continue
      }
      if (w <= 0 || h <= 0 || area < f.minArea || area > f.maxArea ||
          Math.max(w/h,h/w) > f.maxAspect) {
        this.rejected.add('kích thước')
        continue
      }
      const background = this.background.find(p => Math.hypot(x-p.x,cy-p.cy) <= radius)
      if (background) {
        background.time = time
        this.rejected.add('nền tĩnh')
        continue
      }
      if (!t && y >= this.startLine) {
        this.rejected.add('khởi đầu quá thấp')
        continue
      }
      const distance = t ? Math.hypot(x-t.last.x, cy-t.last.cy) : -box.score
      if (t && (distance > cfg.maxDistance*this.height ||
          Math.abs(x-t.last.x) > cfg.maxSideStep*this.height ||
          Math.max(area/t.last.area,t.last.area/area) > cfg.maxAreaChange)) continue
      const deviation = t ? Math.hypot(x-t.last.x-dx, cy-t.last.cy-dy) : 0
      const different = t && box.label !== t.label
      if (different) {
        // Chỉ chấp nhận nhãn dao động sát quỹ đạo dự đoán, không đổi nhãn đã khóa.
        if (!prevPoint || t.last.box.label !== t.label || deviation > radius) continue
      }
      const cost = t ? deviation + (different ? this.height : 0) : -box.score
      if (cost >= best) continue
      best = cost
      match = {box, time, x, cy, y, area}
    }
    if (!match) return
    if (!t) {
      this.track = t = {state: 'DETECTED', history: [], hits: 0, anchor: match}
    }
    if (Math.hypot(match.x-t.anchor.x,match.cy-t.anchor.cy) > radius) {
      t.anchor = match
    } else if (time-t.anchor.time >= f.stillMs) {
      this.background.push({x: match.x, cy: match.cy, time})
      this.track = null
      this.rejected.add('nền tĩnh')
      return
    }
    const prev = t.last
    t.last = match
    t.box = match.box
    t.history.push(match)
    if (t.history.length > 30) t.history.shift()
    if (t.state === 'RESULT') return

    const votes = new Map()
    for (const {box} of t.history) votes.set(box.label, (votes.get(box.label) || 0) + box.score)
    if (!t.id) t.label = [...votes].sort((a,b) => b[1]-a[1])[0][0]
    const same = t.history.filter(p => p.box.label === t.label)
    if (same.length) t.confidence = votes.get(t.label)/same.length
    if (!t.id && same.length >= f.stableFrames) t.id = this.nextId++
    if (!prev) return

    const recent = t.history.filter(p => time-p.time <= cfg.motionWindowMs)
    const first = recent[0]
    const drop = (match.y-first.y)/this.height
    const steps = recent.filter((p,i) => i && p.y > recent[i-1].y).length
    const falling = steps >= cfg.minDownSteps && drop >= cfg.minDrop &&
      drop*1000 >= cfg.minSpeed*(time-first.time) && match.y >= prev.y
    t.state = falling && t.id ? 'FALLING' : 'DETECTED'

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
    if (!t.id || t.hits < cfg.confirmFrames || !falling || match.box.label !== t.label) return
    t.state = 'BIN_DETECTED'
    t.bin = bin.id
    return {trackId: t.id, label: t.label, confidence: t.confidence, binId: bin.id,
            correct: cfg.mapping[t.label] === bin.id}
  }
}
