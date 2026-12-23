import { useState } from 'react';
import { FileText, Shield, Cookie, ArrowLeft } from 'lucide-react';
import { Tabs, Note } from './ui';

export default function LegalView({ initialTab = 'terms', onBack, onResetCookies }) {
  const [tab, setTab] = useState(initialTab);
  const updated = 'December 2026';

  return (
    <div className="space-y-6">
      {onBack && (
        <button type="button" onClick={onBack} className="btn-ghost">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
      )}

      <div className="border border-white/15 bg-[#0a0a0a] p-6 sm:p-8">
        <h1 className="text-3xl font-semibold tracking-tight">
          Legal <span className="font-serif-accent italic font-normal text-neutral-300">&amp;</span> Policies
        </h1>
        <p className="mt-2 text-sm text-neutral-400">
          Last updated: {updated} · Greenstone Audio Academy
        </p>
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'terms', label: 'Terms of Service', icon: FileText },
          { id: 'privacy', label: 'Privacy Policy', icon: Shield },
          { id: 'cookies', label: 'Cookie Policy', icon: Cookie },
        ]}
      />

      {tab === 'terms' && (
        <div className="card space-y-5 p-6 text-sm leading-relaxed text-neutral-300">
          <section className="space-y-2">
            <h2 className="text-base font-semibold uppercase tracking-[0.14em] text-white">1. Purpose &amp; Scope</h2>
            <p>
              Greenstone Audio Academy is an internal, non-commercial educational training platform built to equip church audio volunteers with foundational audio engineering knowledge and campus-specific technical workflows. By accessing or using this site, you agree to these Terms of Service.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold uppercase tracking-[0.14em] text-white">2. Third-Party Multitracks &amp; Educational Audio</h2>
            <p>
              Greenstone Audio Academy <strong>does not own</strong> the copyright to any third-party multitrack practice stems hosted in the Mix Lab. Specifically, the multitrack excerpt from Mike Senior’s <em>“Mystery”</em> (100 BPM) is provided strictly for non-commercial educational purposes via{' '}
              <a href="https://www.cambridge-mt.com" target="_blank" rel="noreferrer" className="underline text-white">cambridge-mt.com</a>. Users must not extract, redistribute, or use these audio files for any commercial purpose without express permission from the copyright holders.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold uppercase tracking-[0.14em] text-white">3. Equipment Documentation &amp; Trademarks</h2>
            <p>
              Product names, models, and technical references (including Allen &amp; Heath dLive / ME-1, Roland VAD716 / Juno, Nord Stage 3, Shure ULXD / PSM, Martin Audio iK42, Netgear, and Dante) remain the trademarks of their respective manufacturers and are referenced solely for volunteer training on installed church equipment.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold uppercase tracking-[0.14em] text-white">4. Safe Live-Sound Operation</h2>
            <p>
              This platform provides educational training and simulations. Always follow on-site supervision, hearing protection practices, electrical safety rules, and authorized audio-lead sign-off before operating live amplifiers, mains power, or console controls.
            </p>
          </section>
        </div>
      )}

      {tab === 'privacy' && (
        <div className="card space-y-5 p-6 text-sm leading-relaxed text-neutral-300">
          <section className="space-y-2">
            <h2 className="text-base font-semibold uppercase tracking-[0.14em] text-white">1. Information We Collect</h2>
            <p>
              When you sign in as a volunteer or admin, the platform stores only the minimum information required to track your training progress: your <strong>Name</strong>, <strong>Email Address</strong>, login timestamps, quiz attempts, exercise completions, and assigned access roles/module unlocks.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold uppercase tracking-[0.14em] text-white">2. How Your Data Is Stored (Local-First MVP)</h2>
            <p>
              In the current static web release, your profile and training progress are stored <strong>locally in your browser’s localStorage</strong> and are not transmitted to external marketing or analytics servers. We never sell, rent, or share volunteer data with third parties.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold uppercase tracking-[0.14em] text-white">3. Your Rights (POPIA / GDPR Alignment)</h2>
            <p>
              You may access, export (via Admin CSV), or permanently delete your local training record at any time by clearing your browser storage for this site or asking an audio team administrator to remove your profile from the Admin Portal.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold uppercase tracking-[0.14em] text-white">4. Optional AI Hints</h2>
            <p>
              AI feedback hints are disabled by default. If an administrator connects a custom AI endpoint in Settings, only the quiz question context (never personal volunteer details) is sent to generate an explanation.
            </p>
          </section>
        </div>
      )}

      {tab === 'cookies' && (
        <div className="card space-y-5 p-6 text-sm leading-relaxed text-neutral-300">
          <section className="space-y-2">
            <h2 className="text-base font-semibold uppercase tracking-[0.14em] text-white">1. What We Use</h2>
            <p>
              Greenstone Audio Academy uses <strong>strictly necessary browser storage</strong> (<code className="text-white">localStorage</code>) rather than invasive tracking cookies. This storage is required for the app to remember who is signed in, your active equipment profile, completed exercises, quiz mastery scores, and your cookie banner preference.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold uppercase tracking-[0.14em] text-white">2. No Advertising or Tracking Cookies</h2>
            <p>
              We do <strong>not</strong> use third-party advertising cookies, social-media tracking pixels, or behavioral profiling scripts. Google Fonts stylesheets are loaded solely to render typography cleanly.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold uppercase tracking-[0.14em] text-white">3. Storage Keys Used</h2>
            <ul className="list-disc space-y-1 pl-5 text-xs text-neutral-400">
              <li><code className="text-white">greenstone-audio-academy:v1</code> — Essential app state (login session, module progress, quiz scores, equipment profiles).</li>
              <li><code className="text-white">greenstone-cookie-consent:v1</code> — Records your acknowledgement of this Cookie &amp; Storage Policy.</li>
            </ul>
          </section>

          {onResetCookies && (
            <Note tone="info">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span>Want to review or update your cookie consent banner choice?</span>
                <button type="button" onClick={onResetCookies} className="btn-ghost !py-1.5 text-xs">
                  Re-open Cookie Banner
                </button>
              </div>
            </Note>
          )}
        </div>
      )}
    </div>
  );
}
