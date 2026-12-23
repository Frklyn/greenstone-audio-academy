import { useState } from 'react';
import { motion } from 'framer-motion';
import { Headphones, Shield, User } from 'lucide-react';
import { useStore } from '../lib/store';

export default function Login({ onOpenLegal }) {
  const store = useStore();
  const [mode, setMode] = useState('volunteer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');

  const submit = (e) => {
    e.preventDefault();
    setErr('');
    if (mode === 'volunteer') {
      if (!name.trim() || !/^\S+@\S+\.\S+$/.test(email)) return setErr('Enter your name and a valid email.');
      store.login(name, email);
    } else if (!store.adminLogin(pin)) setErr('Incorrect admin PIN.');
  };

  return (
    <div className="grid min-h-screen bg-black text-white lg:grid-cols-2">
      {/* Left black editorial brand panel */}
      <div className="flex flex-col justify-between border-b border-white/15 bg-black p-8 sm:p-14 lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-full border border-white bg-white text-black">
            <Headphones className="h-5 w-5" />
          </div>
          <span className="text-xs font-semibold uppercase tracking-[0.3em]">Greenstone</span>
        </div>

        <div className="my-12 space-y-4">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            SERVE <span className="font-serif-accent italic font-normal text-neutral-300">the</span> SOUND
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-neutral-400">
            Hands-on audio engineering academy tailored to Greenstone’s live system — dLive C3500 &amp; CDM64, Roland VAD716, Nord Stage 3, Roland Juno, RF/IEMs, and troubleshooting.
          </p>
        </div>

        <div className="text-[11px] uppercase tracking-[0.25em] text-neutral-500">
          Greenstone Audio Academy · Volunteer Portal
        </div>
      </div>

      {/* Right dark monochrome sign-in form */}
      <div className="grid place-items-center bg-[#060606] p-6 sm:p-12">
        <motion.form onSubmit={submit} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card w-full max-w-md p-8">
          <h2 className="text-2xl font-semibold tracking-tight">Sign In</h2>

          <div className="mt-6 grid grid-cols-2 border border-white/30">
            {[['volunteer', 'Volunteer', User], ['admin', 'Admin', Shield]].map(([id, label, Icon]) => (
              <button
                type="button"
                key={id}
                onClick={() => { setMode(id); setErr(''); }}
                className={`flex items-center justify-center gap-2 py-2.5 text-[11px] font-medium uppercase tracking-[0.2em] transition ${
                  mode === id ? 'bg-white text-black' : 'bg-black text-neutral-400 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          <div className="mt-6">
            {mode === 'volunteer' ? (
              <div className="space-y-4">
                <div>
                  <label className="label">Full Name</label>
                  <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Thandi" />
                </div>
                <div>
                  <label className="label">Email Address</label>
                  <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                </div>
              </div>
            ) : (
              <div>
                <label className="label">Admin Password</label>
                <input className="input" type="password" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="Enter admin password" />
              </div>
            )}
          </div>

          {err && <p className="mt-4 border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">{err}</p>}

          <button className="btn-primary mt-6 w-full">Enter Academy</button>

          {onOpenLegal && (
            <div className="mt-6 flex flex-wrap justify-center gap-4 border-t border-white/10 pt-4 text-[10px] uppercase tracking-[0.18em] text-neutral-500">
              <button type="button" onClick={() => onOpenLegal('terms')} className="hover:text-white">Terms</button>
              <button type="button" onClick={() => onOpenLegal('privacy')} className="hover:text-white">Privacy</button>
              <button type="button" onClick={() => onOpenLegal('cookies')} className="hover:text-white">Cookies</button>
            </div>
          )}
        </motion.form>
      </div>
    </div>
  );
}
