// Khoảng cách và độ dịch chuyển tính theo tỷ lệ chiều cao ảnh.
export default {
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
