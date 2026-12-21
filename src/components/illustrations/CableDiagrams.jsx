import { Badge } from '../ui';

export function XlrDiagram() {
  return (
    <div className="border border-white/15 bg-black p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="eyebrow">Wiring Diagram · 3-Pin XLR Balanced Audio (AES14 Standard)</span>
        <Badge>Pin 1 Ground · Pin 2 Hot (+) · Pin 3 Cold (−)</Badge>
      </div>
      <svg viewBox="0 0 640 200" className="w-full h-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Male XLR (front view) */}
        <circle cx="130" cy="95" r="56" stroke="#ffffff" strokeWidth="2" fill="#0d0d0d" />
        <circle cx="130" cy="95" r="46" stroke="#404040" strokeWidth="1" />
        <circle cx="106" cy="78" r="9" fill="#ffffff" />
        <text x="106" y="82" textAnchor="middle" fill="#000000" fontSize="10" fontWeight="700">1</text>
        <circle cx="154" cy="78" r="9" fill="#ef4444" />
        <text x="154" y="82" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="700">2</text>
        <circle cx="130" cy="118" r="9" fill="#38bdf8" />
        <text x="130" y="122" textAnchor="middle" fill="#000000" fontSize="10" fontWeight="700">3</text>
        <text x="130" y="172" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="600">XLR MALE (PINS)</text>
        <text x="130" y="186" textAnchor="middle" fill="#737373" fontSize="9">Output / Sends signal OUT</text>

        {/* Balanced conductors in center */}
        <line x1="210" y1="62" x2="430" y2="62" stroke="#a3a3a3" strokeWidth="2" strokeDasharray="4 3" />
        <text x="320" y="54" textAnchor="middle" fill="#a3a3a3" fontSize="10">PIN 1 — SHIELD / GROUND (Drain)</text>
        <line x1="210" y1="95" x2="430" y2="95" stroke="#ef4444" strokeWidth="2.5" />
        <text x="320" y="87" textAnchor="middle" fill="#fca5a5" fontSize="10" fontWeight="600">PIN 2 — HOT (+) Signal</text>
        <line x1="210" y1="128" x2="430" y2="128" stroke="#38bdf8" strokeWidth="2.5" />
        <text x="320" y="120" textAnchor="middle" fill="#7dd3fc" fontSize="10" fontWeight="600">PIN 3 — COLD (−) Inverted 180°</text>

        {/* Female XLR (front view - mirrored!) */}
        <circle cx="510" cy="95" r="56" stroke="#ffffff" strokeWidth="2" fill="#0d0d0d" />
        <circle cx="510" cy="95" r="46" stroke="#404040" strokeWidth="1" />
        <circle cx="486" cy="78" r="9" stroke="#ef4444" strokeWidth="2" fill="#1a0d0d" />
        <text x="486" y="82" textAnchor="middle" fill="#fca5a5" fontSize="10" fontWeight="700">2</text>
        <circle cx="534" cy="78" r="9" stroke="#ffffff" strokeWidth="2" fill="#1a1a1a" />
        <text x="534" y="82" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="700">1</text>
        <circle cx="510" cy="118" r="9" stroke="#38bdf8" strokeWidth="2" fill="#0c1c26" />
        <text x="510" y="122" textAnchor="middle" fill="#7dd3fc" fontSize="10" fontWeight="700">3</text>
        <text x="510" y="172" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="600">XLR FEMALE (SOCKETS)</text>
        <text x="510" y="186" textAnchor="middle" fill="#737373" fontSize="9">Input / Receives signal IN (Mirrored!)</text>
      </svg>
    </div>
  );
}

export function JackDiagram() {
  return (
    <div className="border border-white/15 bg-black p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="eyebrow">Wiring Diagram · ¼" (6.35mm) &amp; 3.5mm Jacks — TS vs TRS</span>
        <Badge>TS = Unbalanced Mono · TRS = Balanced Mono OR Stereo</Badge>
      </div>
      <svg viewBox="0 0 640 215" className="w-full h-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* TS Plug */}
        <text x="20" y="30" fill="#ffffff" fontSize="11" fontWeight="600">1. TS JACK (2-CONDUCTOR — UNBALANCED MONO)</text>
        <rect x="20" y="48" width="130" height="34" stroke="#ffffff" strokeWidth="2" fill="#1a1a1a" />
        <text x="85" y="69" textAnchor="middle" fill="#a3a3a3" fontSize="10">BARREL / SHELL</text>
        {/* Sleeve */}
        <rect x="150" y="54" width="120" height="22" stroke="#a3a3a3" strokeWidth="2" fill="#262626" />
        <text x="210" y="69" textAnchor="middle" fill="#ffffff" fontSize="9">SLEEVE (Ground)</text>
        {/* Insulator */}
        <rect x="270" y="54" width="10" height="22" fill="#000000" stroke="#525252" />
        {/* Tip */}
        <path d="M280 54 L310 54 L322 65 L310 76 L280 76 Z" fill="#ef4444" stroke="#ffffff" strokeWidth="1.5" />
        <text x="298" y="68" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="700">TIP</text>
        <text x="345" y="62" fill="#d4d4d4" fontSize="10">Tip = Hot (+) Signal</text>
        <text x="345" y="77" fill="#a3a3a3" fontSize="9">Used for: Guitars, Basses, Keyboard L/R to DI</text>

        {/* Divider */}
        <line x1="20" y1="106" x2="620" y2="106" stroke="#262626" />

        {/* TRS Plug */}
        <text x="20" y="132" fill="#ffffff" fontSize="11" fontWeight="600">2. TRS JACK (3-CONDUCTOR — BALANCED MONO OR UNBALANCED STEREO)</text>
        <rect x="20" y="150" width="130" height="34" stroke="#ffffff" strokeWidth="2" fill="#1a1a1a" />
        <text x="85" y="171" textAnchor="middle" fill="#a3a3a3" fontSize="10">BARREL / SHELL</text>
        {/* Sleeve */}
        <rect x="150" y="156" width="80" height="22" stroke="#a3a3a3" strokeWidth="2" fill="#262626" />
        <text x="190" y="171" textAnchor="middle" fill="#ffffff" fontSize="9">SLEEVE</text>
        {/* Insulator 1 */}
        <rect x="230" y="156" width="8" height="22" fill="#000000" stroke="#525252" />
        {/* Ring */}
        <rect x="238" y="156" width="38" height="22" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.5" />
        <text x="257" y="171" textAnchor="middle" fill="#000000" fontSize="9" fontWeight="700">RING</text>
        {/* Insulator 2 */}
        <rect x="276" y="156" width="8" height="22" fill="#000000" stroke="#525252" />
        {/* Tip */}
        <path d="M284 156 L312 156 L324 167 L312 178 L284 178 Z" fill="#ef4444" stroke="#ffffff" strokeWidth="1.5" />
        <text x="301" y="170" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="700">TIP</text>

        <text x="345" y="158" fill="#ffffff" fontSize="9.5" fontWeight="600">Balanced Mono: Tip = Hot (+), Ring = Cold (−), Sleeve = Gnd</text>
        <text x="345" y="173" fill="#7dd3fc" fontSize="9.5" fontWeight="600">Stereo (Phones/ME-1): Tip = Left, Ring = Right, Sleeve = Gnd</text>
        <text x="345" y="188" fill="#a3a3a3" fontSize="9">XLR Map: Tip → Pin 2 · Ring → Pin 3 · Sleeve → Pin 1</text>
      </svg>
    </div>
  );
}

export function SpeakonDiagram() {
  return (
    <div className="border border-white/15 bg-black p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="eyebrow">Wiring Diagram · Neutrik speakON NL4 &amp; NL8 (Martin Audio iK42 Amps)</span>
        <Badge>Heavy-Gauge Speaker Cable ONLY · Twist Clockwise to Lock</Badge>
      </div>
      <svg viewBox="0 0 640 210" className="w-full h-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* NL4 */}
        <circle cx="150" cy="95" r="64" stroke="#ffffff" strokeWidth="2.2" fill="#0d0d0d" />
        <circle cx="150" cy="95" r="24" stroke="#525252" strokeWidth="1.5" />
        <rect x="144" y="25" width="12" height="10" fill="#ffffff" />
        {/* 4 pins */}
        <circle cx="122" cy="67" r="14" fill="#ef4444" />
        <text x="122" y="71" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="700">1+</text>
        <circle cx="178" cy="67" r="14" fill="#1c1c1c" stroke="#ef4444" strokeWidth="2" />
        <text x="178" y="71" textAnchor="middle" fill="#fca5a5" fontSize="10" fontWeight="700">1−</text>
        <circle cx="122" cy="123" r="14" fill="#38bdf8" />
        <text x="122" y="127" textAnchor="middle" fill="#000000" fontSize="10" fontWeight="700">2+</text>
        <circle cx="178" cy="123" r="14" fill="#1c1c1c" stroke="#38bdf8" strokeWidth="2" />
        <text x="178" y="127" textAnchor="middle" fill="#7dd3fc" fontSize="10" fontWeight="700">2−</text>
        <text x="150" y="180" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="600">NL4 (4-POLE / 2 CHANNELS)</text>
        <text x="150" y="195" textAnchor="middle" fill="#a3a3a3" fontSize="9">1+/1− = Ch 1 (or LF) · 2+/2− = Ch 2 (or HF)</text>

        {/* NL8 */}
        <circle cx="480" cy="95" r="68" stroke="#ffffff" strokeWidth="2.2" fill="#0d0d0d" />
        <circle cx="480" cy="95" r="24" stroke="#525252" strokeWidth="1.5" />
        <rect x="474" y="21" width="12" height="10" fill="#ffffff" />
        {[
          { lbl: '1+', x: 455, y: 50, bg: '#ef4444', tc: '#fff' },
          { lbl: '1−', x: 505, y: 50, bg: '#1c1c1c', tc: '#fca5a5', st: '#ef4444' },
          { lbl: '2+', x: 530, y: 78, bg: '#38bdf8', tc: '#000' },
          { lbl: '2−', x: 530, y: 112, bg: '#1c1c1c', tc: '#7dd3fc', st: '#38bdf8' },
          { lbl: '3+', x: 505, y: 140, bg: '#fcd34d', tc: '#000' },
          { lbl: '3−', x: 455, y: 140, bg: '#1c1c1c', tc: '#fde68a', st: '#fcd34d' },
          { lbl: '4+', x: 430, y: 112, bg: '#4ade80', tc: '#000' },
          { lbl: '4−', x: 430, y: 78, bg: '#1c1c1c', tc: '#86efac', st: '#4ade80' },
        ].map((p) => (
          <g key={p.lbl}>
            <circle cx={p.x} cy={p.y} r="12" fill={p.bg} stroke={p.st || 'none'} strokeWidth="1.8" />
            <text x={p.x} y={p.y + 3.5} textAnchor="middle" fill={p.tc} fontSize="8.5" fontWeight="700">{p.lbl}</text>
          </g>
        ))}
        <text x="480" y="182" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="600">NL8 (8-POLE / 4 AMP CHANNELS)</text>
        <text x="480" y="197" textAnchor="middle" fill="#a3a3a3" fontSize="9">Used on Greenstone Martin Audio iK42 (Ch 1–4 in 1 cable!)</text>
      </svg>
    </div>
  );
}

export function TurnaroundDiagram() {
  return (
    <div className="border border-white/15 bg-black p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="eyebrow">Wiring Diagram · Turnarounds, Polarity Reversers &amp; Y-Cables</span>
        <Badge>Essential Stagebox Problem Solvers</Badge>
      </div>
      <div className="grid gap-3 md:grid-cols-3 text-xs">
        <div className="border border-white/15 bg-[#0d0d0d] p-3 space-y-1.5">
          <div className="font-semibold text-white">XLR Gender Turnarounds (M↔M / F↔F)</div>
          <p className="text-neutral-400">Wired straight through: <code>1→1, 2→2, 3→3</code>. Lets you reverse the direction of a snake line (e.g. using an input line as a monitor return in an emergency).</p>
        </div>
        <div className="border border-white/15 bg-[#0d0d0d] p-3 space-y-1.5">
          <div className="font-semibold text-white">Polarity Reverse Barrel (Ø)</div>
          <p className="text-neutral-400">Swaps Hot &amp; Cold: <code>1→1, 2→3, 3→2</code>. Flips phase 180° physically if an analog rig has no polarity button or a cable is wired backwards.</p>
        </div>
        <div className="border border-white/15 bg-[#0d0d0d] p-3 space-y-1.5">
          <div className="font-semibold text-white">TRS Stereo → Dual TS Y-Cable</div>
          <p className="text-neutral-400">Splits <code>Tip → Left TS</code> and <code>Ring → Right TS</code> (shared Sleeve). Used to feed a stereo Shure IEM transmitter from an Allen &amp; Heath <strong>ME-1 Phones</strong> jack!</p>
        </div>
      </div>
    </div>
  );
}

export function Cat5Diagram() {
  const pins = [
    { n: 1, name: 'Orange / White', color: '#fb923c', stripe: true, pair: 'TX+' },
    { n: 2, name: 'Orange', color: '#ea580c', stripe: false, pair: 'TX−' },
    { n: 3, name: 'Green / White', color: '#4ade80', stripe: true, pair: 'RX+' },
    { n: 4, name: 'Blue', color: '#2563eb', stripe: false, pair: 'Bi-D' },
    { n: 5, name: 'Blue / White', color: '#60a5fa', stripe: true, pair: 'Bi-D' },
    { n: 6, name: 'Green', color: '#16a34a', stripe: false, pair: 'RX−' },
    { n: 7, name: 'Brown / White', color: '#a16207', stripe: true, pair: 'Bi-D' },
    { n: 8, name: 'Brown', color: '#713f12', stripe: false, pair: 'Bi-D' },
  ];
  return (
    <div className="border border-white/15 bg-black p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="eyebrow">Wiring Diagram · Cat5e / Cat6 STP &amp; EtherCon (T568B Standard)</span>
        <Badge>Max 100m · Shielded STP + Drain Wire Required for gigaACE / ME-1 / Dante</Badge>
      </div>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {pins.map((p) => (
          <div key={p.n} className="border border-white/15 bg-[#0d0d0d] p-2 text-center">
            <div className="font-mono text-[10px] text-neutral-400">PIN {p.n}</div>
            <div
              className="mx-auto my-2 h-10 w-4 border border-white/25"
              style={{
                background: p.stripe
                  ? `repeating-linear-gradient(45deg, ${p.color}, ${p.color} 4px, #ffffff 4px, #ffffff 8px)`
                  : p.color,
              }}
            />
            <div className="text-[10px] font-medium leading-tight text-white">{p.name}</div>
            <div className="mt-0.5 font-mono text-[9px] text-neutral-500">{p.pair}</div>
          </div>
        ))}
      </div>
      <p className="text-xs text-neutral-400">
        <strong className="text-white">Pro Audio Rule (Allen &amp; Heath / Dante):</strong> Always use <strong>stranded tour-grade STP (Shielded Twisted Pair) Cat5e or Cat6</strong> with locking Neutrik <strong>EtherCon</strong> shells, wired identically <strong>T568B on both ends</strong> (straight-through), with the foil shield drain wire bonded to the metal RJ45 shell to prevent electrostatic dropouts!
      </p>
    </div>
  );
}
