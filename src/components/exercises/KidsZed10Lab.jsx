import { useState } from 'react';
import { Wrench, CheckCircle2, XCircle, RotateCcw } from 'lucide-react';
import { useStore } from '../../lib/store';
import { Badge, Note } from '../ui';

const SCENARIOS = [
  {
    id: 'usb-aux',
    title: 'Singers cannot hear the Backing Track in their shared PSM900 IEMs',
    symptom: 'The USB backing track sounds great in the Kids room through the Wharfedale speakers, and Vocal 1 & 2 can hear their own voices in their IEMs — just no music.',
    choices: [
      'Turn up the grey PLAYBACK TO AUX knob on the ZED-10',
      'Press the red 48v to Mics button',
      'Unplug the Wharfedale Top link cable',
      'Re-scan Bodypack 2 to a different frequency',
    ],
    answer: 0,
    explain: 'PLAYBACK LEVEL feeds the Main Mix (Wharfedale PA), while PLAYBACK TO AUX feeds the Aux bus going to the shared Shure PSM900.',
  },
  {
    id: 'psm-rf',
    title: 'Both Vocal 1 & Vocal 2 have zero IEM audio and blue RF LEDs are OFF',
    symptom: 'Audio is reaching the ZED-10 Aux Out, but neither singer hears anything and the blue RF indicator is off on both P9RA+ bodypacks.',
    choices: [
      'Check that the front-panel RF switch on the Shure P9T transmitter is turned ON',
      'Turn up the Wharfedale Subwoofer volume',
      'Turn down M1 and M2 Gain',
      'Switch the laptop out of USB Audio CODEC',
    ],
    answer: 0,
    explain: 'When the P9T RF switch is OFF (muted for scanning), no wireless carrier is transmitted, so the blue RF LED stays off on both synced bodypacks.',
  },
  {
    id: 'p9t-clip',
    title: 'Red CLIP LED is flashing constantly on the Shure P9T transmitter',
    symptom: 'Vocal 1 & 2 say their in-ears sound distorted and harsh whenever they sing loudly.',
    choices: [
      'Lower AUX MIX LEVEL (or P9T ▼ level) and verify P9T AUDIO > INPUT is set to +4 dBu Line',
      'Switch P9T AUDIO > INPUT to -10 dBV Aux',
      'Turn up PLAYBACK TO AUX',
      'Unplug the P9T antenna',
    ],
    answer: 0,
    explain: 'Per the Shure PSM900 manual, red CLIP means input overload. Reduce the Aux send / P9T level or switch input sensitivity to +4 dBu so only the top two yellow LEDs flicker.',
  },
  {
    id: 'sub-no-top',
    title: 'Wharfedale Subwoofer is booming, but the Wharfedale Top is silent',
    symptom: 'You hear heavy muffled bass in the Kids room, but zero vocal clarity from the Top cabinet.',
    choices: [
      'Check the XLR Link cable from the Sub to the Top AND verify the Top speaker is powered ON',
      'Turn on 48v to Mics on the ZED-10',
      'Switch the P9T to Stereo mode',
      'Press Listen (PFL) on M1',
    ],
    answer: 0,
    explain: 'The Main Mix goes via the mult into the Sub first, then links out to the Top. A loose link cable or powered-off Top leaves only the Sub running.',
  },
  {
    id: 'usb-silent',
    title: 'Laptop is playing the backing track, but ZED-10 has zero USB audio',
    symptom: 'PLAYBACK LEVEL is turned up, Wharfedale PA is on, and the laptop timer is moving — no music comes out.',
    choices: [
      'Check that the laptop audio output is set to "USB Audio CODEC" and laptop volume is up',
      'Press the HPF button on M1 and M2',
      'Change the batteries in Bodypack 1',
      'Turn off AUX MIX LEVEL',
    ],
    answer: 0,
    explain: 'Laptops often default back to internal speakers — always confirm the OS output device is set to USB Audio CODEC.',
  },
];

export default function KidsZed10Lab() {
  const store = useStore();
  const [picks, setPicks] = useState({});

  const answered = Object.keys(picks).length;
  const correct = SCENARIOS.filter((s) => picks[s.id] === s.answer).length;

  const choose = (id, i) => {
    const next = { ...picks, [id]: i };
    setPicks(next);
    if (Object.keys(next).length === SCENARIOS.length) {
      store.recordExercise('kidsZed10Lab', SCENARIOS.filter((s) => next[s.id] === s.answer).length / SCENARIOS.length);
    }
  };

  return (
    <div className="card space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Wrench className="h-5 w-5 text-white" />
            <h3 className="text-lg font-semibold">Kids Church Practical Troubleshooting Lab</h3>
          </div>
          <p className="text-sm text-neutral-400">Solve 5 real Kids Church Sunday scenarios on the ZED-10, USB backing track, shared Shure PSM900, and Wharfedale PA.</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge>{correct}/{SCENARIOS.length} solved</Badge>
          <button type="button" className="btn-ghost !py-1.5" onClick={() => setPicks({})}><RotateCcw className="h-4 w-4" />Reset</button>
        </div>
      </div>

      <div className="space-y-4">
        {SCENARIOS.map((sc, idx) => {
          const picked = picks[sc.id];
          const done = picked !== undefined;
          const ok = picked === sc.answer;
          return (
            <div key={sc.id} className="border border-white/15 bg-black p-4 space-y-3">
              <div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-neutral-500">Scenario 0{idx + 1}</div>
                <div className="font-semibold text-white">{sc.title}</div>
                <p className="mt-1 text-xs text-neutral-400">{sc.symptom}</p>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {sc.choices.map((c, i) => {
                  const isSel = picked === i;
                  const isRight = i === sc.answer;
                  let cls = 'border-white/15 bg-[#0d0d0d] text-neutral-200 hover:border-white';
                  if (done) {
                    if (isRight) cls = 'border-white bg-white text-black font-medium';
                    else if (isSel) cls = 'border-red-500 bg-red-500/15 text-red-300';
                    else cls = 'border-white/10 bg-black text-neutral-500 opacity-50';
                  }
                  return (
                    <button key={i} type="button" disabled={done} onClick={() => choose(sc.id, i)}
                      className={`flex items-start justify-between gap-2 border p-3 text-left text-xs transition ${cls}`}>
                      <span>{c}</span>
                      {done && isRight && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                      {done && isSel && !isRight && <XCircle className="h-4 w-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              {done && <Note tone={ok ? 'ok' : 'warn'}>{sc.explain}</Note>}
            </div>
          );
        })}
      </div>

      {answered === SCENARIOS.length && (
        <Note tone={correct === SCENARIOS.length ? 'ok' : 'info'}>
          Completed all {SCENARIOS.length} Kids Church drills ({correct}/{SCENARIOS.length} correct).
        </Note>
      )}
    </div>
  );
}
