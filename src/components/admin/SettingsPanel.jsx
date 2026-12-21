import { useState } from 'react';
import { Save, Sparkles, RotateCcw } from 'lucide-react';
import { useStore } from '../../lib/store';
import { Note } from '../ui';

export default function SettingsPanel() {
  const store = useStore();
  const { config } = store.state;
  const ai = config.ai;

  const [passMarkPct, setPassMarkPct] = useState(Math.round(config.passMark * 100));
  const [questionsPerQuiz, setQuestionsPerQuiz] = useState(config.questionsPerQuiz);
  const [adminPin, setAdminPin] = useState(config.adminPin);
  const [unlockAll, setUnlockAll] = useState(config.unlockAll);
  const [codeM2, setCodeM2] = useState(config.inviteCodes?.m2 || 'GS-CONSOLE');
  const [codeM6, setCodeM6] = useState(config.inviteCodes?.m6 || 'GS-DANTE');
  const [codeM7, setCodeM7] = useState(config.inviteCodes?.m7 || 'GS-TRACKS');

  const [aiEnabled, setAiEnabled] = useState(ai.enabled);
  const [endpoint, setEndpoint] = useState(ai.endpoint || '');
  const [quickModel, setQuickModel] = useState(ai.quickModel || '');
  const [detailedModel, setDetailedModel] = useState(ai.detailedModel || '');
  const [modelOptionsText, setModelOptionsText] = useState((ai.modelOptions || []).join('\n'));
  const [saved, setSaved] = useState(false);

  const modelList = modelOptionsText.split('\n').map((s) => s.trim()).filter(Boolean);

  const save = () => {
    store.setConfig({
      passMark: Math.min(1, Math.max(0.5, Number(passMarkPct) / 100)),
      questionsPerQuiz: Math.max(3, Math.min(30, Number(questionsPerQuiz))),
      adminPin: adminPin.trim() || config.adminPin,
      unlockAll,
      inviteCodes: {
        m2: codeM2.trim().toUpperCase(),
        m6: codeM6.trim().toUpperCase(),
        m7: codeM7.trim().toUpperCase(),
      },
      ai: {
        enabled: aiEnabled,
        endpoint: endpoint.trim(),
        quickModel: quickModel.trim(),
        detailedModel: detailedModel.trim(),
        modelOptions: modelList,
      },
    });
    setSaved(true);
  };

  return (
    <div className="space-y-5">
      <div className="card space-y-4 p-5">
        <h2 className="text-lg font-semibold">Curriculum & Access Settings</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label">Quiz Pass Mark (%)</label>
            <input className="input" type="number" min={50} max={100} value={passMarkPct} onChange={(e) => { setPassMarkPct(e.target.value); setSaved(false); }} />
          </div>
          <div>
            <label className="label">Questions per Quiz</label>
            <input className="input" type="number" min={3} max={30} value={questionsPerQuiz} onChange={(e) => { setQuestionsPerQuiz(e.target.value); setSaved(false); }} />
          </div>
          <div>
            <label className="label">Admin PIN (MVP local auth)</label>
            <input className="input" value={adminPin} onChange={(e) => { setAdminPin(e.target.value); setSaved(false); }} />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-neutral-300">
          <input type="checkbox" checked={unlockAll} onChange={(e) => { setUnlockAll(e.target.checked); setSaved(false); }} className="h-4 w-4 accent-white" />
          Unlock all core modules immediately for volunteers (invite-only modules still require an invite)
        </label>
        <div className="border-t border-white/15 pt-4">
          <div className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-white">Invite-Only Module Codes</div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label className="label">The Console (M2)</label><input className="input font-mono uppercase" value={codeM2} onChange={(e) => { setCodeM2(e.target.value); setSaved(false); }} /></div>
            <div><label className="label">Dante Networking (M6)</label><input className="input font-mono uppercase" value={codeM6} onChange={(e) => { setCodeM6(e.target.value); setSaved(false); }} /></div>
            <div><label className="label">Tracks &amp; Ableton (M7)</label><input className="input font-mono uppercase" value={codeM7} onChange={(e) => { setCodeM7(e.target.value); setSaved(false); }} /></div>
          </div>
        </div>
      </div>

      {/* AI Model Switcher Config — no hardcoded model names in UI */}
      <div className="card space-y-4 p-5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-brand-400" />
          <h2 className="text-lg font-semibold">AI Model Switcher (Configurable)</h2>
        </div>
        <p className="text-sm text-slate-400">
          Model names are stored here as config — never hardcoded in components. Swap models anytime as new versions ship. Without an endpoint, quiz hints cleanly fall back to deterministic channel-list explanations.
        </p>

        <label className="flex items-center gap-2 text-sm text-slate-200">
          <input type="checkbox" checked={aiEnabled} onChange={(e) => { setAiEnabled(e.target.checked); setSaved(false); }} className="h-4 w-4 accent-brand-500" />
          Enable live AI hints via backend proxy endpoint
        </label>

        <div>
          <label className="label">AI Proxy Endpoint URL (POST {"{ model, mode, prompt }"} → {"{ text }"})</label>
          <input className="input" value={endpoint} onChange={(e) => { setEndpoint(e.target.value); setSaved(false); }} placeholder="https://your-function.cloudfunctions.net/audioHint" />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="label">Quick Hints Model</label>
            <select className="input" value={quickModel} onChange={(e) => { setQuickModel(e.target.value); setSaved(false); }}>
              {modelList.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Detailed Explanations Model</label>
            <select className="input" value={detailedModel} onChange={(e) => { setDetailedModel(e.target.value); setSaved(false); }}>
              {modelList.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="label">Available Model IDs (one per line)</label>
          <textarea className="input h-24 font-mono text-xs" value={modelOptionsText} onChange={(e) => { setModelOptionsText(e.target.value); setSaved(false); }} />
        </div>

        {saved && <Note tone="ok">Settings saved.</Note>}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <button className="btn-danger" onClick={() => { if (window.confirm('Reset all local data, profiles, and quiz history?')) store.resetAll(); }}>
            <RotateCcw className="h-4 w-4" />Reset All Local Data
          </button>
          <button className="btn-primary" onClick={save}><Save className="h-4 w-4" />Save Settings</button>
        </div>
      </div>
    </div>
  );
}
