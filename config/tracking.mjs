// Khoảng cách và độ dịch chuyển tính theo tỷ lệ chiều cao ảnh.
export default {
  filters: {
    zone: null, chai_nhua: 60, giay: 55, rac_khac: 65,
    minArea: 0.1, maxArea: 30, maxAspect: 8, stableFrames: 3, stillMs: 1800
  },
  stillRadius: 0.025,
  maxAreaChange: 2.5,
  maxSideStep: 0.10,
  maxDistance: 0.28,
  timeoutMs: 450,
  motionWindowMs: 300,
  minDrop: 0.055,
  minSpeed: 0.35, // chiều cao ảnh / giây
  minDownSteps: 2,
  confirmFrames: 2,
  point: 'centroid', // hoặc 'bottom-center'
  mapping: {chai_nhua: 'bin_plastic', giay: 'bin_paper', rac_khac: 'bin_general'}
}
