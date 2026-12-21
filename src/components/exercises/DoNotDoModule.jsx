import { ExternalLink, FileText, ShieldAlert, CheckSquare, Square } from 'lucide-react';
import { useStore } from '../../lib/store';
import { Badge, DraftBanner, Note } from '../ui';

export default function DoNotDoModule() {
  const store = useStore();
  const { video } = store.state;
  const rules = video.rules || [];
  const ackCount = rules.filter((r) => store.ruleAcked(r.id)).length;

  return (
    <div className="space-y-5">
      <div className="card space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold">{video.title || 'Training Video & “What Not To Do”'}</h3>
            <p className="text-sm text-slate-400">
              Watch the team’s training clip, read the transcript/notes, and acknowledge every “What Not To Do” rule.
            </p>
          </div>
          {video.icloudUrl && (
            <a href={video.icloudUrl} target="_blank" rel="noreferrer" className="btn-primary">
              <ExternalLink className="h-4 w-4" />Open iCloud Video
            </a>
          )}
        </div>

        <Note tone="info">
          iCloud shared album links are opened directly in your browser rather than scraped or downloaded. Admins can also paste an optional embed URL, transcript, and rules in <strong>Admin → Video & Rules</strong>.
        </Note>

        {video.embedUrl && (
          <div className="aspect-video overflow-hidden rounded-xl border border-white/10 bg-black">
            <iframe src={video.embedUrl} title={video.title} className="h-full w-full" allowFullScreen />
          </div>
        )}

        {(video.transcript || video.notes) && (
          <div className="grid gap-4 md:grid-cols-2">
            {video.notes && (
              <div className="rounded-xl border border-white/10 bg-ink-950/60 p-4">
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  <FileText className="h-4 w-4 text-brand-400" />Admin Notes
                </div>
                <p className="whitespace-pre-wrap text-sm text-slate-200">{video.notes}</p>
              </div>
            )}
            {video.transcript && (
              <div className="rounded-xl border border-white/10 bg-ink-950/60 p-4">
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  <FileText className="h-4 w-4 text-brand-400" />Transcript
                </div>
                <p className="max-h-60 overflow-auto whitespace-pre-wrap text-sm text-slate-300">{video.transcript}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Structured What Not To Do Checklist */}
      <div className="card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-red-400" />
            <h3 className="text-lg font-semibold">“What Not To Do” Checklist</h3>
          </div>
          {rules.length > 0 && <Badge className={ackCount === rules.length ? '!text-brand-400' : ''}>{ackCount}/{rules.length} acknowledged</Badge>}
        </div>

        {rules.length === 0 ? (
          <DraftBanner title="Placeholder — pending admin rules">
            No “What Not To Do” rules have been entered yet. We do not invent rules from the iCloud video. Sign in as Admin → <strong>Video & Rules</strong> to add the final rules and transcript; Module 8 quiz questions will generate automatically from them.
          </DraftBanner>
        ) : (
          <div className="space-y-2.5">
            {rules.map((r) => {
              const ack = store.ruleAcked(r.id);
              return (
                <button key={r.id} type="button" onClick={() => { store.ackRule(r.id, !ack); if (!ack && ackCount + 1 === rules.length) store.recordExercise('doNotDo', 1); }}
                  className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${ack ? 'border-brand-500/40 bg-brand-500/10' : 'border-white/10 bg-ink-800 hover:border-white/20'}`}>
                  {ack ? <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-brand-400" /> : <Square className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" />}
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-red-300">DO NOT: {r.action}</span>
                      {r.severity && <Badge className={r.severity === 'critical' ? '!border-red-500/40 !text-red-300' : ''}>{r.severity}</Badge>}
                    </div>
                    {r.why && <p className="mt-1 text-xs text-slate-400"><strong>Why:</strong> {r.why}</p>}
                    {r.doInstead && <p className="mt-0.5 text-xs text-brand-400"><strong>Do instead:</strong> {r.doInstead}</p>}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
