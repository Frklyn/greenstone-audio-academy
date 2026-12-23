import { Cookie } from 'lucide-react';

export const COOKIE_KEY = 'greenstone-cookie-consent:v1';

export default function CookieBanner({ visible, onAccept, onOpenPolicy }) {
  if (!visible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-white/25 bg-black/95 px-4 py-4 backdrop-blur sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3 text-xs leading-relaxed text-neutral-300">
          <Cookie className="mt-0.5 h-4 w-4 shrink-0 text-white" />
          <p>
            <strong className="uppercase tracking-[0.15em] text-white">Cookies &amp; Local Storage:</strong>{' '}
            We use essential browser storage solely to save your sign-in session, quiz progress, and equipment profile. No advertising or tracking cookies are used.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button type="button" onClick={onOpenPolicy} className="btn-ghost !px-3.5 !py-2 text-[11px]">
            Cookie Policy
          </button>
          <button type="button" onClick={onAccept} className="btn-primary !px-4 !py-2 text-[11px]">
            Accept Essential
          </button>
        </div>
      </div>
    </div>
  );
}
