import { Boxes } from 'lucide-react';
import { useStore } from '../lib/store';

export default function ProfileSwitcher({ dark = false }) {
  const store = useStore();
  const { profiles } = store.state;
  return (
    <label
      className={`flex min-w-0 max-w-full items-center gap-2 border px-3 py-1.5 ${
        dark ? 'border-white/25 bg-black text-white' : 'border-[#e5e5e5] bg-white text-black'
      }`}
    >
      <Boxes className={`h-3.5 w-3.5 shrink-0 ${dark ? 'text-white/70' : 'text-[#555555]'}`} />
      <span className={`hidden shrink-0 text-[10px] font-medium uppercase tracking-[0.22em] xl:inline ${dark ? 'text-white/50' : 'text-[#555555]'}`}>
        Rig
      </span>
      <select
        value={store.profile.id}
        onChange={(e) => store.setActiveProfile(e.target.value)}
        className={`w-full min-w-0 truncate bg-transparent text-xs focus:outline-none ${dark ? 'text-white' : 'text-black'}`}
      >
        {profiles.map((p) => (
          <option key={p.id} value={p.id} className="bg-black text-white">
            {p.shortName || p.name}
          </option>
        ))}
      </select>
    </label>
  );
}
