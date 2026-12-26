import { useEffect, useState } from 'react';
import { ArrowLeft, BookOpen, Wrench, ClipboardCheck, Table2, CheckCircle2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { Badge, DraftBanner, ICONS, Tabs } from './ui';
import { DataView, InputsTable, OutputsTable, DirectOutsTable, TieLinesTable, PatchSheetTable } from './DataTables';
import ExerciseHost from './exercises/ExerciseHost';
import QuizRunner from './QuizRunner';
import { EarAndWaveDiagram, Me1Diagram, DliveSystemDiagram, Vad716Diagram, SignalChainDiagram, GainMeterDiagram, PowerOrderDiagram, TroubleshootFlowDiagram } from './illustrations/HardwareDiagrams';
import { XlrDiagram, JackDiagram, SpeakonDiagram, TurnaroundDiagram, Cat5Diagram } from './illustrations/CableDiagrams';
import { Zed10PhotoDiagram, Psm900KidsDiagram, KidsPaChainDiagram } from './illustrations/KidsDiagrams';
import { LessonWidget, QuickCheck } from './LessonInteractive';

const DIAGRAMS = {
  earWave: EarAndWaveDiagram,
  me1: Me1Diagram,
  dlive: DliveSystemDiagram,
  vad716: Vad716Diagram,
  signalChain: SignalChainDiagram,
  gainMeter: GainMeterDiagram,
  powerOrder: PowerOrderDiagram,
  troubleshootFlow: TroubleshootFlowDiagram,
  xlr: XlrDiagram,
  jack: JackDiagram,
  speakon: SpeakonDiagram,
  turnaround: TurnaroundDiagram,
  cat5: Cat5Diagram,
  zed10Photo: Zed10PhotoDiagram,
  psm900Kids: Psm900KidsDiagram,
  kidsPaChain: KidsPaChainDiagram,
};

export default function ModuleView({ moduleId, initialTab, onBack, onOpen }) {
  const store = useStore();
  const mod = store.modules.find((m) => m.id === moduleId);
  const { profile, user } = store;

  const defaultTab = initialTab || (mod?.lessons?.length ? 'lessons' : mod?.exercises?.length ? 'exercises' : 'quiz');
  const [tab, setTab] = useState(defaultTab);
  const [refTab, setRefTab] = useState('inputs');

  useEffect(() => {
    setTab(initialTab || (mod?.lessons?.length ? 'lessons' : mod?.exercises?.length ? 'exercises' : 'quiz'));
  }, [moduleId, initialTab, mod]);

  // Mark lessons viewed when the learner opens the Lessons tab (also clears remedial gate)
  useEffect(() => {
    if (tab === 'lessons' && mod?.lessons?.length) {
      mod.lessons.forEach((l) => store.markLesson(l.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, moduleId, profile.id]);

  if (!mod) return null;
  const Icon = ICONS[mod.icon] || BookOpen;
  const best = store.bestPct(user.id, profile.id, mod.id);

  const tabs = [
    ...(mod.lessons?.length ? [{ id: 'lessons', label: `Lessons (${mod.lessons.length})`, icon: BookOpen }] : []),
    ...(mod.exercises?.length ? [{ id: 'exercises', label: `Exercises (${mod.exercises.length})`, icon: Wrench }] : []),
    { id: 'reference', label: 'Reference Data', icon: Table2 },
    { id: 'quiz', label: 'Module Quiz', icon: ClipboardCheck },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button className="btn-ghost" onClick={onBack}><ArrowLeft className="h-4 w-4" />All Modules</button>
        <div className="flex items-center gap-2">
          <Badge>{profile.shortName}</Badge>
          {best !== null && (
            <Badge className={best >= store.state.config.passMark ? '!text-brand-400' : '!text-amber-300'}>
              Best: {Math.round(best * 100)}%
            </Badge>
          )}
        </div>
      </div>

      <div className="card p-5">
        <div className="flex items-start gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-500/15 text-brand-400">
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-400">Module {mod.order}</div>
            <h1 className="text-xl font-bold md:text-2xl">{mod.title}</h1>
            <p className="mt-1 text-sm text-slate-400">{mod.summary}</p>
          </div>
        </div>
        {mod.draftNote && <div className="mt-4"><DraftBanner>{mod.draftNote}</DraftBanner></div>}
      </div>

      <Tabs tabs={tabs} value={tab} onChange={setTab} />

      {tab === 'lessons' && (
        <div className="space-y-4">
          {mod.lessons.map((lesson) => (
            <div key={lesson.id} className="card space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">{lesson.title}</h2>
                <div className="flex items-center gap-2">
                  {lesson.draft && <Badge className="!border-amber-500/30 !text-amber-300">Draft</Badge>}
                  {store.lessonViewed(lesson.id) && (
                    <span className="inline-flex items-center gap-1 text-xs text-brand-400"><CheckCircle2 className="h-3.5 w-3.5" />Reviewed</span>
                  )}
                </div>
              </div>
              <div className="space-y-2 text-sm leading-relaxed text-neutral-300">
                {lesson.body.map((p, i) => <p key={i}>{p}</p>)}
              </div>
              {lesson.diagram && DIAGRAMS[lesson.diagram] && (() => { const D = DIAGRAMS[lesson.diagram]; return <div className="pt-2"><D /></div>; })()}
              {lesson.widget && <LessonWidget name={lesson.widget} />}
              {lesson.dataView && lesson.dataView !== 'rack' && <div className="pt-2"><DataView view={lesson.dataView} profile={profile} /></div>}
              {lesson.dataView === 'rack' && <div className="pt-2"><ExerciseHost id="rackView" /></div>}
              {lesson.quickCheck && <QuickCheck check={lesson.quickCheck} />}
            </div>
          ))}
          <div className="flex justify-end gap-2">
            {mod.exercises?.length > 0 && <button className="btn-ghost" onClick={() => setTab('exercises')}>Practice Exercises</button>}
            <button className="btn-primary" onClick={() => setTab('quiz')}>Take Module Quiz</button>
          </div>
        </div>
      )}

      {tab === 'exercises' && (
        <div className="space-y-5">
          {mod.exercises.map((exId) => <ExerciseHost key={exId} id={exId} />)}
          <div className="flex justify-end">
            <button className="btn-primary" onClick={() => setTab('quiz')}>Proceed to Module Quiz</button>
          </div>
        </div>
      )}

      {tab === 'reference' && (
        <div className="space-y-4">
          <Tabs
            tabs={[
              { id: 'inputs', label: 'Inputs' },
              { id: 'outputs', label: 'Outputs' },
              { id: 'tieLines', label: 'TIE Lines' },
              { id: 'directOuts', label: 'MEu Direct Outs' },
              { id: 'patchSheet', label: 'Patch Sheet (Draft)' },
            ]}
            value={refTab}
            onChange={setRefTab}
          />
          {refTab === 'inputs' && <InputsTable profile={profile} />}
          {refTab === 'outputs' && <OutputsTable profile={profile} />}
          {refTab === 'tieLines' && <TieLinesTable profile={profile} />}
          {refTab === 'directOuts' && <DirectOutsTable profile={profile} />}
          {refTab === 'patchSheet' && <PatchSheetTable profile={profile} />}
        </div>
      )}

      {tab === 'quiz' && (
        <QuizRunner
          module={mod}
          onGoRemedial={(rem) => onOpen(rem.moduleId, 'lessons')}
        />
      )}
    </div>
  );
}
