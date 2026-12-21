import { useMemo, useState } from 'react';
import { CheckCircle2, XCircle, Sparkles, RotateCcw, AlertTriangle, ArrowRight } from 'lucide-react';
import { useStore } from '../lib/store';
import { buildQuiz, cryptoSeed } from '../lib/quizEngine';
import { getFeedback, resolveModel } from '../lib/ai';
import { Badge, DraftBanner, Note } from './ui';

export default function QuizRunner({ module, onGoRemedial }) {
  const store = useStore();
  const { user, profile, state } = store;
  const passMark = state.config.passMark;
  const remedial = store.remedialPending(user.id, profile.id, module.id);

  const [seed, setSeed] = useState(() => cryptoSeed());
  const quiz = useMemo(
    () => buildQuiz(module, profile, {
      count: state.config.questionsPerQuiz,
      seenIds: store.seenIds(user.id, profile.id, module.id),
      missedIds: store.missedIds(user.id, profile.id, module.id),
      ctx: { video: state.video },
      seed,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [module.id, profile.id, seed, state.config.questionsPerQuiz, state.video.updatedAt],
  );

  const [idx, setIdx] = useState(0);
  const [chosen, setChosen] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [finished, setFinished] = useState(null);
  const [aiHint, setAiHint] = useState(null);
  const [loadingHint, setLoadingHint] = useState(false);

  if (remedial) {
    return (
      <div className="card space-y-4 p-6">
        <Note tone="warn">
          <div className="font-semibold">Remedial review required before retrying</div>
          <p className="mt-1">
            Your last attempt on <strong>{module.title}</strong> did not reach {Math.round(passMark * 100)}%. Review <strong>“{remedial.label}”</strong> first so you can nail the retry.
          </p>
        </Note>
        <button className="btn-primary" onClick={() => onGoRemedial(remedial)}>
          Open “{remedial.label}” <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  if (!quiz.questions.length) {
    return (
      <DraftBanner title="No quiz questions available yet">
        {module.id === 'm8'
          ? 'Add rules in Admin → Video & Rules to generate Module 8 quiz questions automatically.'
          : 'This equipment profile does not have enough data yet for this module’s quiz.'}
      </DraftBanner>
    );
  }

  const restart = () => {
    setSeed(cryptoSeed());
    setIdx(0);
    setChosen(null);
    setAnswers([]);
    setFinished(null);
    setAiHint(null);
  };

  if (finished) {
    const pct = Math.round(finished.pct * 100);
    const nextRemedial = !finished.passed ? module.remedial : null;
    return (
      <div className="card space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs uppercase text-slate-400">Quiz Result · {profile.shortName}</div>
            <h3 className="mt-1 text-2xl font-bold">
              {finished.score}/{finished.total} ({pct}%) —{' '}
              <span className={finished.passed ? 'text-brand-400' : 'text-red-400'}>
                {finished.passed ? 'Passed' : `Need ${Math.round(passMark * 100)}%`}
              </span>
            </h3>
          </div>
          <div className="flex gap-2">
            {nextRemedial ? (
              <button className="btn-primary" onClick={() => onGoRemedial(nextRemedial)}>
                Review “{nextRemedial.label}” <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button className="btn-primary" onClick={restart}><RotateCcw className="h-4 w-4" />Try Again</button>
            )}
          </div>
        </div>

        {nextRemedial && (
          <Note tone="warn">
            Adaptive learning: review <strong>“{nextRemedial.label}”</strong> before retrying this quiz.
          </Note>
        )}

        <div className="space-y-2">
          {finished.answers.map((a, i) => (
            <div key={i} className={`rounded-xl border p-3 text-sm ${a.correct ? 'border-brand-500/30 bg-brand-500/5' : 'border-red-500/30 bg-red-500/5'}`}>
              <div className="flex items-start gap-2">
                {a.correct ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />}
                <div>
                  <div className="font-medium">{a.q}</div>
                  {!a.correct && <div className="mt-1 text-xs text-slate-400">{a.explain}</div>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const q = quiz.questions[idx];
  const answered = chosen !== null;
  const isCorrect = chosen === q.answer;
  const ai = state.config.ai;

  const pick = (optIdx) => {
    if (answered) return;
    setChosen(optIdx);
    setAiHint(null);
  };

  const next = () => {
    const record = { qid: q.id, q: q.q, correct: isCorrect, explain: q.explain, tags: q.tags || [] };
    const nextAnswers = [...answers, record];
    if (idx + 1 >= quiz.questions.length) {
      const attempt = store.recordAttempt(module.id, nextAnswers);
      setFinished(attempt);
    } else {
      setAnswers(nextAnswers);
      setIdx(idx + 1);
      setChosen(null);
      setAiHint(null);
    }
  };

  const askAi = async (mode) => {
    setLoadingHint(true);
    const res = await getFeedback({
      ai,
      mode,
      question: q,
      chosen: q.options[chosen],
      explanation: q.explain,
      profileName: profile.name,
    });
    setAiHint(res);
    setLoadingHint(false);
  };

  return (
    <div className="card space-y-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400">
        <div className="flex items-center gap-2">
          <Badge>Question {idx + 1} / {quiz.questions.length}</Badge>
          {q.source && <Badge>{q.source}</Badge>}
        </div>
        <span>Randomized · Pass ≥ {Math.round(passMark * 100)}% · Pool: {quiz.poolSize} unique questions</span>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-ink-700">
        <div className="h-full bg-brand-500 transition-all" style={{ width: `${((idx + (answered ? 1 : 0)) / quiz.questions.length) * 100}%` }} />
      </div>

      <h3 className="text-lg font-semibold leading-snug">{q.q}</h3>

      <div className="space-y-2">
        {q.options.map((opt, i) => {
          const selected = chosen === i;
          const right = i === q.answer;
          let cls = 'border-white/10 bg-ink-800 hover:border-brand-500/40';
          if (answered) {
            if (right) cls = 'border-brand-500 bg-brand-500/15 text-brand-300';
            else if (selected) cls = 'border-red-500 bg-red-500/15 text-red-300';
            else cls = 'border-white/5 bg-ink-900 opacity-50';
          }
          return (
            <button key={i} type="button" disabled={answered} onClick={() => pick(i)}
              className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition ${cls}`}>
              <span>{opt}</span>
              {answered && right && <CheckCircle2 className="h-4 w-4 text-brand-400" />}
              {answered && selected && !right && <XCircle className="h-4 w-4 text-red-400" />}
            </button>
          );
        })}
      </div>

      {answered && (
        <div className="space-y-3">
          <Note tone={isCorrect ? 'ok' : 'warn'}>
            <div className="font-semibold">{isCorrect ? 'Correct!' : 'Not quite — here is why:'}</div>
            <p className="mt-1">{q.explain}</p>
          </Note>

          {!isCorrect && (
            <div className="flex flex-wrap items-center gap-2">
              {['quick', 'detailed'].map((mode) => {
                const modelName = resolveModel(ai, mode);
                return (
                  <button key={mode} type="button" disabled={loadingHint} onClick={() => askAi(mode)} className="btn-ghost !py-1.5 text-xs">
                    <Sparkles className="h-3.5 w-3.5 text-brand-400" />
                    {mode === 'quick' ? 'Quick hint' : 'Detailed explanation'}
                    {ai?.enabled && modelName ? ` (${modelName})` : ''}
                  </button>
                );
              })}
            </div>
          )}

          {aiHint && (
            <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 text-sm text-sky-100">
              <div className="mb-1 flex items-center gap-2 text-xs text-sky-300">
                <Sparkles className="h-3.5 w-3.5" />
                {aiHint.offline ? 'Built-in channel-list hint (AI endpoint not connected)' : `AI Feedback · ${aiHint.model}`}
              </div>
              <p>{aiHint.text}</p>
              {aiHint.error && (
                <p className="mt-1 flex items-center gap-1 text-xs text-amber-300">
                  <AlertTriangle className="h-3 w-3" />Fallback used ({aiHint.error})
                </p>
              )}
            </div>
          )}

          <div className="flex justify-end">
            <button className="btn-primary" onClick={next}>
              {idx + 1 >= quiz.questions.length ? 'Finish Quiz' : 'Next Question'} <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
