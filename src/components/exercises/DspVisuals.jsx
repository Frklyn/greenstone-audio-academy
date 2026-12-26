import { computeCombinedCurve, computeCompOutputDb, dbToY, fmtHz, hzToX } from '../../lib/dspMath';

const GRID_HZ = [50, 100, 200, 500, 1000, 2000, 5000, 10000];
const GRID_DB = [-12, -6, 0, 6, 12];
const ZONES = [
  { label: 'SUB', hz: 35 },
  { label: 'BASS', hz: 110 },
  { label: 'MUD', hz: 320 },
  { label: 'MID', hz: 1000 },
  { label: 'PRESENCE', hz: 3500 },
  { label: 'AIR', hz: 12000 },
];

export const BAND_COLORS = {
  lf: '#ef4444',
  lmf: '#f59e0b',
  hmf: '#38bdf8',
  hf: '#a78bfa',
};

/**
 * Console-style Parametric EQ Frequency Response Graph (20 Hz – 20 kHz, -18 to +18 dB)
 * Shows combined HPF + 4-band EQ curve + clickable band handles.
 */
export function ParametricEqGraph({
  hpfOn,
  hpfFreq,
  eqOn = true,
  bands, // { lf, lmf, hmf, hf } each { type, freq, gain, q }
  activeBand,
  onSelectBand,
  height = 175,
}) {
  const W = 640;
  const H = height;
  const PAD_L = 32;
  const PAD_R = 12;
  const PAD_T = 22;
  const PAD_B = 22;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  const bandList = [
    { key: 'lf', num: '1', label: 'LF', ...bands.lf },
    { key: 'lmf', num: '2', label: 'LMF', ...bands.lmf },
    { key: 'hmf', num: '3', label: 'HMF', ...bands.hmf },
    { key: 'hf', num: '4', label: 'HF', ...bands.hf },
  ];

  const filters = [
    ...(hpfOn ? [{ type: 'highpass', freq: hpfFreq, gain: 0, q: 0.707, enabled: true }] : []),
    ...bandList.map((b) => ({
      type: b.type,
      freq: b.freq,
      gain: eqOn ? b.gain : 0,
      q: b.q,
      enabled: eqOn,
    })),
  ];

  const curve = computeCombinedCurve(filters, plotW, plotH, { steps: 120, minDb: -18, maxDb: 18 });
  const zeroY = PAD_T + dbToY(0, plotH, -18, 18);

  const pathD = curve
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${(PAD_L + p.x).toFixed(1)} ${(PAD_T + p.y).toFixed(1)}`)
    .join(' ');

  const areaD = `${pathD} L ${(PAD_L + plotW).toFixed(1)} ${zeroY.toFixed(1)} L ${PAD_L.toFixed(1)} ${zeroY.toFixed(1)} Z`;

  // Active band individual dashed preview
  const selBand = bandList.find((b) => b.key === activeBand);
  const selCurve = selBand && eqOn
    ? computeCombinedCurve(
        [{ type: selBand.type, freq: selBand.freq, gain: selBand.gain, q: selBand.q, enabled: true }],
        plotW,
        plotH,
        { steps: 90, minDb: -18, maxDb: 18 },
      )
    : null;

  const selPathD = selCurve
    ? selCurve.map((p, i) => `${i === 0 ? 'M' : 'L'} ${(PAD_L + p.x).toFixed(1)} ${(PAD_T + p.y).toFixed(1)}`).join(' ')
    : '';

  return (
    <div className="w-full border border-white/15 bg-black">
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full select-none">
        {/* Frequency Zone Labels */}
        {ZONES.map((z) => (
          <text
            key={z.label}
            x={PAD_L + hzToX(z.hz, plotW)}
            y={13}
            textAnchor="middle"
            fill="#737373"
            fontSize="8"
            fontFamily="monospace"
            letterSpacing="1.2"
          >
            {z.label}
          </text>
        ))}

        {/* Vertical Frequency Grid */}
        {GRID_HZ.map((hz) => {
          const x = PAD_L + hzToX(hz, plotW);
          return (
            <g key={hz}>
              <line x1={x} y1={PAD_T} x2={x} y2={PAD_T + plotH} stroke="#1f1f1f" strokeWidth="1" />
              <text
                x={x}
                y={H - 6}
                textAnchor="middle"
                fill="#737373"
                fontSize="8.5"
                fontFamily="monospace"
              >
                {hz >= 1000 ? `${hz / 1000}k` : hz}
              </text>
            </g>
          );
        })}

        {/* Horizontal dB Grid */}
        {GRID_DB.map((db) => {
          const y = PAD_T + dbToY(db, plotH, -18, 18);
          const isZero = db === 0;
          return (
            <g key={db}>
              <line
                x1={PAD_L}
                y1={y}
                x2={PAD_L + plotW}
                y2={y}
                stroke={isZero ? '#525252' : '#1c1c1c'}
                strokeWidth={isZero ? '1.2' : '1'}
                strokeDasharray={isZero ? '' : '2,3'}
              />
              <text
                x={PAD_L - 5}
                y={y + 3}
                textAnchor="end"
                fill={isZero ? '#a3a3a3' : '#666666'}
                fontSize="8"
                fontFamily="monospace"
              >
                {db > 0 ? `+${db}` : db}
              </text>
            </g>
          );
        })}

        {/* Plot Border */}
        <rect x={PAD_L} y={PAD_T} width={plotW} height={plotH} fill="none" stroke="#262626" strokeWidth="1" />

        {/* Clip to Plot Area */}
        <defs>
          <clipPath id="eq-plot-clip">
            <rect x={PAD_L} y={PAD_T} width={plotW} height={plotH} />
          </clipPath>
        </defs>

        <g clipPath="url(#eq-plot-clip)">
          {/* Shaded Combined Response */}
          <path d={areaD} fill={eqOn || hpfOn ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.03)'} />

          {/* Selected Band Individual Curve */}
          {selPathD && (
            <path
              d={selPathD}
              fill="none"
              stroke={BAND_COLORS[activeBand] || '#ffffff'}
              strokeWidth="1.25"
              strokeDasharray="4,3"
              opacity="0.7"
            />
          )}

          {/* Combined EQ Curve */}
          <path
            d={pathD}
            fill="none"
            stroke={eqOn || hpfOn ? '#ffffff' : '#666666'}
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* HPF Marker */}
          {hpfOn && (
            <g>
              <line
                x1={PAD_L + hzToX(hpfFreq, plotW)}
                y1={PAD_T}
                x2={PAD_L + hzToX(hpfFreq, plotW)}
                y2={PAD_T + plotH}
                stroke="#34d399"
                strokeWidth="1"
                strokeDasharray="3,2"
              />
              <circle
                cx={PAD_L + hzToX(hpfFreq, plotW)}
                cy={PAD_T + dbToY(-3, plotH, -18, 18)}
                r="4"
                fill="#34d399"
              />
              <text
                x={PAD_L + hzToX(hpfFreq, plotW) + 5}
                y={PAD_T + 11}
                fill="#34d399"
                fontSize="8.5"
                fontFamily="monospace"
                fontWeight="bold"
              >
                HPF {fmtHz(hpfFreq)}
              </text>
            </g>
          )}

          {/* 4 Interactive Band Handles */}
          {bandList.map((b) => {
            const x = PAD_L + hzToX(b.freq, plotW);
            const y = PAD_T + dbToY(eqOn ? b.gain : 0, plotH, -18, 18);
            const color = BAND_COLORS[b.key];
            const isSel = activeBand === b.key;
            return (
              <g
                key={b.key}
                onClick={() => onSelectBand && onSelectBand(b.key)}
                className="cursor-pointer"
              >
                {isSel && (
                  <circle cx={x} cy={y} r="11" fill="none" stroke={color} strokeWidth="1.5" opacity="0.7" />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={isSel ? '7.5' : '6'}
                  fill={eqOn ? color : '#333333'}
                  stroke="#000000"
                  strokeWidth="1.5"
                />
                <text
                  x={x}
                  y={y + 3}
                  textAnchor="middle"
                  fill="#000000"
                  fontSize="8"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {b.num}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}

/**
 * Compressor Transfer Curve (Input dB vs Output dB) + Live Gain Reduction Meter
 */
export function CompressorCurveGraph({
  enabled,
  threshold,
  ratio,
  knee = 6,
  makeupDb = 0,
  grDb = 0,
}) {
  const S = 156;
  const PAD = 24;
  const plot = S - PAD - 10;
  const toX = (db) => PAD + ((db + 48) / 48) * plot;
  const toY = (db) => 10 + ((0 - db) / 48) * plot;

  const pts = [];
  for (let db = -48; db <= 0; db += 1) {
    const out = Math.min(0, computeCompOutputDb(db, { threshold, ratio, knee, makeupDb, enabled }));
    pts.push(`${db === -48 ? 'M' : 'L'} ${toX(db).toFixed(1)} ${toY(out).toFixed(1)}`);
  }
  const threshX = toX(threshold);
  const threshOut = Math.min(0, computeCompOutputDb(threshold, { threshold, ratio, knee, makeupDb, enabled }));
  const threshY = toY(threshOut);

  return (
    <div className="flex items-stretch gap-3">
      <div className="border border-white/15 bg-black p-1 shrink-0">
        <svg viewBox={`0 0 ${S} ${S}`} className="block h-[142px] w-[142px] select-none">
          {/* Grid */}
          {[-36, -24, -12, 0].map((db) => (
            <g key={db}>
              <line x1={toX(db)} y1={10} x2={toX(db)} y2={10 + plot} stroke="#1d1d1d" strokeWidth="1" />
              <line x1={PAD} y1={toY(db)} x2={PAD + plot} y2={toY(db)} stroke="#1d1d1d" strokeWidth="1" />
              <text x={PAD - 4} y={toY(db) + 3} textAnchor="end" fill="#666" fontSize="7.5" fontFamily="monospace">
                {db}
              </text>
              <text x={toX(db)} y={S - 4} textAnchor="middle" fill="#666" fontSize="7.5" fontFamily="monospace">
                {db}
              </text>
            </g>
          ))}
          <rect x={PAD} y={10} width={plot} height={plot} fill="none" stroke="#2e2e2e" strokeWidth="1" />

          {/* 1:1 Unity Reference Diagonal */}
          <line
            x1={toX(-48)}
            y1={toY(-48)}
            x2={toX(0)}
            y2={toY(0)}
            stroke="#404040"
            strokeWidth="1"
            strokeDasharray="3,3"
          />

          {/* Threshold Vertical Line */}
          {enabled && (
            <line
              x1={threshX}
              y1={10}
              x2={threshX}
              y2={10 + plot}
              stroke="#fbbf24"
              strokeWidth="1"
              strokeDasharray="2,2"
              opacity="0.6"
            />
          )}

          {/* Transfer Curve */}
          <path
            d={pts.join(' ')}
            fill="none"
            stroke={enabled ? '#fbbf24' : '#666666'}
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Threshold Point */}
          {enabled && <circle cx={threshX} cy={threshY} r="3.5" fill="#fbbf24" stroke="#000" strokeWidth="1" />}

          <text x={PAD + 3} y={20} fill="#737373" fontSize="7.5" fontFamily="monospace">
            OUT dB
          </text>
          <text x={PAD + plot - 2} y={10 + plot - 4} textAnchor="end" fill="#737373" fontSize="7.5" fontFamily="monospace">
            IN dB
          </text>
        </svg>
      </div>

      {/* Vertical Gain Reduction Meter */}
      <div className="flex flex-col items-center justify-between border border-white/15 bg-black px-2.5 py-2 w-14 shrink-0">
        <span className="text-[9px] font-mono uppercase text-neutral-400">GR</span>
        <div className="relative my-1.5 w-3.5 flex-1 bg-[#171717] border border-white/10 overflow-hidden">
          <div
            className="absolute top-0 left-0 right-0 bg-amber-400 transition-all duration-75"
            style={{ height: `${Math.min(100, (grDb / 20) * 100)}%` }}
          />
        </div>
        <span className="font-mono text-[10px] font-semibold text-amber-300">-{grDb.toFixed(1)}</span>
      </div>
    </div>
  );
}
