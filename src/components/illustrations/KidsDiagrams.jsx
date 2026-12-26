import { useState } from 'react';
import { Badge } from '../ui';

const ZED_ZONES = [
  { id: 'm1m2', label: 'M1 & M2 (Vocals 1 & 2)', detail: 'Plug Vocal 1 into M1 XLR and Vocal 2 into M2 XLR. Set red GAIN using Listen (PFL), press 100 Hz HPF IN on both, turn up grey AUX knob to feed their shared PSM900 IEMs, and use red LEVEL for the room.' },
  { id: 'usb', label: 'USB Backing Track', detail: 'Laptop connects to the square USB port (top right). Use PLAYBACK LEVEL (red knob) for room volume and PLAYBACK TO AUX (grey knob) so both singers hear the backing track in their shared IEMs!' },
  { id: 'aux', label: 'AUX OUT → Shure PSM900', detail: 'Balanced ¼" TRS cable leaves AUX OUT (top right) into the Shure P9T Rear Audio Input (L/CH1). Master volume for the shared IEM bus is controlled by AUX MIX LEVEL.' },
  { id: 'main', label: 'MAIN MIX OUT → Mult → Wharfedale', detail: 'Balanced L & R XLR outputs (top right) feed the stage mult (multicore) → Wharfedale Subwoofer → Linked to Wharfedale Top Speakers. Controlled by MAIN MIX LEVEL.' },
  { id: '48v', label: '48v to Mics (Global Switch)', detail: 'WARNING: One single red button switches +48V phantom power to ALL four mic inputs (M1–M4) at once. Keep OFF for standard dynamic vocal mics or wireless receivers.' },
];

export function Zed10PhotoDiagram() {
  const [zone, setZone] = useState(ZED_ZONES[0]);
  return (
    <div className="border border-white/15 bg-black p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-semibold text-white">Allen &amp; Heath ZED-10 — Kids Church Console Map</div>
        <Badge>Click a section below to inspect</Badge>
      </div>
      <div className="overflow-hidden border border-white/15 bg-[#0a0a0a] p-2">
        <img src="./images/zed10.jpg" alt="Allen & Heath ZED-10 Console" className="mx-auto max-h-[420px] w-auto object-contain" />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {ZED_ZONES.map((z) => (
          <button key={z.id} type="button" onClick={() => setZone(z)}
            className={`border px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] transition ${
              zone.id === z.id ? 'border-white bg-white text-black' : 'border-white/25 bg-black text-neutral-300 hover:border-white'
            }`}>
            {z.label}
          </button>
        ))}
      </div>
      <div className="border border-white/15 bg-[#0d0d0d] p-3 text-xs leading-relaxed text-neutral-200">
        <strong className="uppercase tracking-[0.14em] text-white">{zone.label}: </strong>
        {zone.detail}
      </div>
    </div>
  );
}

export function Psm900KidsDiagram() {
  return (
    <div className="border border-white/15 bg-black p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-semibold text-white">Shared IEM Signal Flow — ZED-10 Aux → Shure PSM900 (Vocal 1 &amp; Vocal 2)</div>
        <Badge>1 × P9T Transmitter (MONO) → 2 × P9RA+ Bodypacks</Badge>
      </div>
      <svg viewBox="0 0 680 190" className="w-full h-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* ZED-10 Aux */}
        <rect x="15" y="45" width="165" height="100" stroke="#ffffff" strokeWidth="2" fill="#121212" />
        <text x="97" y="72" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="600">ZED-10 AUX BUS</text>
        <text x="97" y="92" textAnchor="middle" fill="#a3a3a3" fontSize="8.5">M1 Aux + M2 Aux</text>
        <text x="97" y="106" textAnchor="middle" fill="#a3a3a3" fontSize="8.5">+ Playback to Aux</text>
        <text x="97" y="128" textAnchor="middle" fill="#22d3ee" fontSize="9" fontWeight="600">AUX OUT (¼" TRS)</text>

        {/* Cable */}
        <line x1="180" y1="95" x2="235" y2="95" stroke="#22d3ee" strokeWidth="2.5" />

        {/* Shure P9T */}
        <rect x="235" y="38" width="195" height="114" stroke="#ffffff" strokeWidth="2.2" fill="#1a1a1a" />
        <text x="332" y="64" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="600">SHURE PSM900 P9T</text>
        <text x="332" y="82" textAnchor="middle" fill="#d4d4d4" fontSize="8.5">Input: L/CH1 (Balanced TRS)</text>
        <text x="332" y="98" textAnchor="middle" fill="#fcd34d" fontSize="8.5" fontWeight="600">AUDIO &gt; MODE: MONO</text>
        <text x="332" y="114" textAnchor="middle" fill="#a3a3a3" fontSize="8.5">Yellow LEDs flicker · No Red Clip</text>
        <text x="332" y="134" textAnchor="middle" fill="#4ade80" fontSize="8.5">RF Switch: OFF for Scan → ON to Play</text>

        {/* Wireless RF arcs */}
        <path d="M430 95 L485 52 M430 95 L485 138" stroke="#ffffff" strokeWidth="1.8" strokeDasharray="4 3" />
        <text x="458" y="99" textAnchor="middle" fill="#a3a3a3" fontSize="8">SAME FREQ</text>

        {/* Bodypack 1 */}
        <rect x="485" y="20" width="180" height="62" stroke="#4f86e8" strokeWidth="2" fill="#0d1320" />
        <text x="575" y="44" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="600">VOCAL 1 (P9RA+)</text>
        <text x="575" y="62" textAnchor="middle" fill="#93c5fd" fontSize="8.5">Blue RF LED ON · IR Synced</text>

        {/* Bodypack 2 */}
        <rect x="485" y="108" width="180" height="62" stroke="#4f86e8" strokeWidth="2" fill="#0d1320" />
        <text x="575" y="132" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="600">VOCAL 2 (P9RA+)</text>
        <text x="575" y="150" textAnchor="middle" fill="#93c5fd" fontSize="8.5">Synced to SAME P9T (No Re-Scan!)</text>
      </svg>
    </div>
  );
}

export function KidsPaChainDiagram() {
  return (
    <div className="border border-white/15 bg-black p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-semibold text-white">Kids Church PA Path — Mult → Wharfedale Sub → Linked Top</div>
        <Badge>Power Speakers ON LAST · OFF FIRST</Badge>
      </div>
      <svg viewBox="0 0 680 140" className="w-full h-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="10" y="28" width="140" height="84" stroke="#ffffff" strokeWidth="2" fill="#121212" />
        <text x="80" y="60" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="600">ZED-10 MAIN MIX</text>
        <text x="80" y="78" textAnchor="middle" fill="#a3a3a3" fontSize="8.5">L &amp; R XLR Out</text>
        <text x="80" y="94" textAnchor="middle" fill="#a3a3a3" fontSize="8">Turn ON First</text>

        <line x1="150" y1="70" x2="185" y2="70" stroke="#ffffff" strokeWidth="2" />

        <rect x="185" y="34" width="120" height="72" stroke="#a3a3a3" strokeWidth="1.8" fill="#0d0d0d" />
        <text x="245" y="65" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="600">STAGE MULT</text>
        <text x="245" y="83" textAnchor="middle" fill="#a3a3a3" fontSize="8.5">(Multicore Snake)</text>

        <line x1="305" y1="70" x2="340" y2="70" stroke="#fcd34d" strokeWidth="2.5" />

        <rect x="340" y="24" width="155" height="92" stroke="#fcd34d" strokeWidth="2" fill="#171408" />
        <text x="417" y="54" textAnchor="middle" fill="#fde68a" fontSize="10" fontWeight="600">WHARFEDALE SUB</text>
        <text x="417" y="72" textAnchor="middle" fill="#d4d4d4" fontSize="8.5">Internal Crossover</text>
        <text x="417" y="88" textAnchor="middle" fill="#a3a3a3" fontSize="8">Keeps Bass (&lt;100 Hz)</text>
        <text x="417" y="103" textAnchor="middle" fill="#fde68a" fontSize="8">LINK / HPF OUT →</text>

        <line x1="495" y1="70" x2="530" y2="70" stroke="#ffffff" strokeWidth="2.5" />

        <rect x="530" y="28" width="140" height="84" stroke="#ffffff" strokeWidth="2" fill="#121212" />
        <text x="600" y="60" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="600">WHARFEDALE TOP</text>
        <text x="600" y="78" textAnchor="middle" fill="#d4d4d4" fontSize="8.5">Linked from Sub</text>
        <text x="600" y="94" textAnchor="middle" fill="#a3a3a3" fontSize="8">Mids &amp; Highs (Vocals)</text>
      </svg>
    </div>
  );
}
