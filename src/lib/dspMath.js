// Pure Audio EQ Cookbook biquad frequency response & compressor transfer-curve math
// Matches Web Audio API BiquadFilterNode magnitude response analytically.

export const MIN_HZ = 20;
export const MAX_HZ = 20000;
const LOG_MIN = Math.log10(MIN_HZ);
const LOG_MAX = Math.log10(MAX_HZ);

export function hzToX(hz, width) {
  const clamped = Math.max(MIN_HZ, Math.min(MAX_HZ, hz));
  return ((Math.log10(clamped) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * width;
}

export function xToHz(x, width) {
  const norm = Math.max(0, Math.min(1, x / width));
  return Math.pow(10, LOG_MIN + norm * (LOG_MAX - LOG_MIN));
}

export function dbToY(db, height, minDb = -18, maxDb = 18) {
  const clamped = Math.max(minDb, Math.min(maxDb, db));
  return ((maxDb - clamped) / (maxDb - minDb)) * height;
}

function biquadCoeffs(type, freq, gainDb = 0, Q = 1, fs = 48000) {
  const f0 = Math.max(10, Math.min(fs * 0.49, freq));
  const w0 = (2 * Math.PI * f0) / fs;
  const cosW0 = Math.cos(w0);
  const sinW0 = Math.sin(w0);
  const q = Math.max(0.1, Q || 0.707);
  const A = Math.pow(10, (gainDb || 0) / 40);

  let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;

  if (type === 'highpass') {
    const alpha = sinW0 / (2 * q);
    b0 = (1 + cosW0) / 2;
    b1 = -(1 + cosW0);
    b2 = (1 + cosW0) / 2;
    a0 = 1 + alpha;
    a1 = -2 * cosW0;
    a2 = 1 - alpha;
  } else if (type === 'lowpass') {
    const alpha = sinW0 / (2 * q);
    b0 = (1 - cosW0) / 2;
    b1 = 1 - cosW0;
    b2 = (1 - cosW0) / 2;
    a0 = 1 + alpha;
    a1 = -2 * cosW0;
    a2 = 1 - alpha;
  } else if (type === 'peaking') {
    const alpha = sinW0 / (2 * q);
    b0 = 1 + alpha * A;
    b1 = -2 * cosW0;
    b2 = 1 - alpha * A;
    a0 = 1 + alpha / A;
    a1 = -2 * cosW0;
    a2 = 1 - alpha / A;
  } else if (type === 'lowshelf') {
    const alpha = (sinW0 / 2) * Math.sqrt((A + 1 / A) * (1 / Math.min(q, 2) - 1) + 2);
    const twoSqrtAAlpha = 2 * Math.sqrt(A) * (isFinite(alpha) ? alpha : sinW0 / Math.SQRT2);
    b0 = A * (A + 1 - (A - 1) * cosW0 + twoSqrtAAlpha);
    b1 = 2 * A * (A - 1 - (A + 1) * cosW0);
    b2 = A * (A + 1 - (A - 1) * cosW0 - twoSqrtAAlpha);
    a0 = A + 1 + (A - 1) * cosW0 + twoSqrtAAlpha;
    a1 = -2 * (A - 1 + (A + 1) * cosW0);
    a2 = A + 1 + (A - 1) * cosW0 - twoSqrtAAlpha;
  } else if (type === 'highshelf') {
    const alpha = (sinW0 / 2) * Math.sqrt((A + 1 / A) * (1 / Math.min(q, 2) - 1) + 2);
    const twoSqrtAAlpha = 2 * Math.sqrt(A) * (isFinite(alpha) ? alpha : sinW0 / Math.SQRT2);
    b0 = A * (A + 1 + (A - 1) * cosW0 + twoSqrtAAlpha);
    b1 = -2 * A * (A - 1 + (A + 1) * cosW0);
    b2 = A * (A + 1 + (A - 1) * cosW0 - twoSqrtAAlpha);
    a0 = A + 1 - (A - 1) * cosW0 + twoSqrtAAlpha;
    a1 = 2 * (A - 1 - (A + 1) * cosW0);
    a2 = A + 1 - (A - 1) * cosW0 - twoSqrtAAlpha;
  }

  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0 };
}

export function evalBiquadDb(type, freq, gainDb, Q, evalHz, fs = 48000) {
  if ((type === 'peaking' || type === 'lowshelf' || type === 'highshelf') && Math.abs(gainDb) < 0.01) {
    return 0;
  }
  const { b0, b1, b2, a1, a2 } = biquadCoeffs(type, freq, gainDb, Q, fs);
  const w = (2 * Math.PI * evalHz) / fs;
  const cos1 = Math.cos(w);
  const sin1 = Math.sin(w);
  const cos2 = Math.cos(2 * w);
  const sin2 = Math.sin(2 * w);

  const numRe = b0 + b1 * cos1 + b2 * cos2;
  const numIm = -(b1 * sin1 + b2 * sin2);
  const denRe = 1 + a1 * cos1 + a2 * cos2;
  const denIm = -(a1 * sin1 + a2 * sin2);

  const magSq = (numRe * numRe + numIm * numIm) / Math.max(1e-18, denRe * denRe + denIm * denIm);
  return 10 * Math.log10(Math.max(1e-12, magSq));
}

export function computeCombinedCurve(filters, width, height, { steps = 110, minDb = -18, maxDb = 18 } = {}) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const hz = Math.pow(10, LOG_MIN + t * (LOG_MAX - LOG_MIN));
    let totalDb = 0;
    for (const f of filters) {
      if (!f || f.enabled === false) continue;
      totalDb += evalBiquadDb(f.type, f.freq, f.gain ?? 0, f.q ?? 0.707, hz);
    }
    const x = t * width;
    const y = dbToY(totalDb, height, minDb, maxDb);
    pts.push({ x, y, hz, db: totalDb });
  }
  return pts;
}

export function computeCompOutputDb(inputDb, { threshold = -18, ratio = 4, knee = 6, makeupDb = 0, enabled = true }) {
  if (!enabled || ratio <= 1) return Math.min(0, inputDb);
  const T = threshold;
  const R = Math.max(1, ratio);
  const W = Math.max(0, knee);
  let outDb = inputDb;

  if (W > 0 && 2 * (inputDb - T) > -W && 2 * (inputDb - T) < W) {
    const delta = inputDb - T + W / 2;
    outDb = inputDb + ((1 / R - 1) * delta * delta) / (2 * W);
  } else if (inputDb > T) {
    outDb = T + (inputDb - T) / R;
  }
  return Math.max(-48, Math.min(6, outDb + (makeupDb || 0)));
}

export function fmtHz(hz) {
  if (hz >= 1000) {
    const k = hz / 1000;
    return `${k >= 10 ? k.toFixed(0) : k.toFixed(1).replace(/\.0$/, '')} kHz`;
  }
  return `${Math.round(hz)} Hz`;
}
