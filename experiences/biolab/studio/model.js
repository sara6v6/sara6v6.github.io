/* Interface units describe movement and preparation progress only. */
const BioModel = Object.freeze({
  tilt(value){return Math.max(-24, Math.min(24, Math.round(value)))},
  transfer(portion, angle, elapsed){
    return Math.min(1, portion + Math.min(45, elapsed) * Math.max(0, angle - 32) / 67000);
  },
  hasNetwork(sample){return sample.phase === 2 && sample.condition === 'warm'}
});
