import { useMemo, useState } from 'react';
import { BookOpen, Layers, Search, RotateCw, CheckCircle2, RotateCcw, Shuffle } from 'lucide-react';
import glossary from '../data/glossary.json';
import { Badge, Tabs } from './ui';

const CATEGORIES = ['All', 'Physics & Ear', 'Mixing & Processing', 'Equipment'];

export default function GlossaryView() {
  const [tab, setTab] = useState('glossary');
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');

  // Flashcard state
  const [deckOrder, setDeckOrder] = useState(() => glossary.map((g) => g.id));
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState({});
  const [reviewMissedOnly, setReviewMissedOnly] = useState(false);

  const filteredList = useMemo(() => {
    const q = query.trim().toLowerCase();
    return glossary.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return `${item.term} ${item.short} ${item.context} ${item.category}`.toLowerCase().includes(q);
    });
  }, [category, query]);

  const activeDeck = useMemo(() => {
    const byId = new Map(glossary.map((g) => [g.id, g]));
    return deckOrder
      .map((id) => byId.get(id))
      .filter((item) => item && (category === 'All' || item.category === category))
      .filter((item) => (!reviewMissedOnly ? true : !known[item.id]));
  }, [deckOrder, category, reviewMissedOnly, known]);

  const safeIdx = activeDeck.length ? Math.min(cardIdx, activeDeck.length - 1) : 0;
  const currentCard = activeDeck[safeIdx];
  const knownCount = activeDeck.filter((c) => known[c.id]).length;

  const shuffleDeck = () => {
    setDeckOrder((prev) => {
      const a = [...prev];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    });
    setCardIdx(0);
    setFlipped(false);
  };

  const markCard = (isKnown) => {
    if (!currentCard) return;
    setKnown((k) => ({ ...k, [currentCard.id]: isKnown }));
    setFlipped(false);
    setCardIdx((i) => (i + 1 < activeDeck.length ? i + 1 : 0));
  };

  return (
    <div className="space-y-6">
      {/* Header band */}
      <div className="border border-white/15 bg-[#0a0a0a] p-6 sm:p-8">
        <h1 className="text-3xl font-semibold tracking-tight">
          Audio Glossary <span className="font-serif-accent italic font-normal text-neutral-300">&amp;</span> Flashcards
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-neutral-400">
          Look up any sound physics concept, mixing term, or piece of Greenstone equipment — then switch to Flashcards to test yourself before Sunday.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'glossary', label: `Glossary (${glossary.length})`, icon: BookOpen },
            { id: 'flashcards', label: 'Flashcard Self-Test', icon: Layers },
          ]}
        />

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => { setCategory(c); setCardIdx(0); setFlipped(false); }}
              className={`border px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.18em] transition ${
                category === c ? 'border-white bg-white text-black' : 'border-white/20 bg-black text-neutral-400 hover:border-white hover:text-white'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {tab === 'glossary' && (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-neutral-500" />
            <input
              className="input pl-9"
              placeholder="Search terms, gear (e.g. ME-1, Dyn8, Phase, VAD716)…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {filteredList.map((item) => (
              <div key={item.id} className="card flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-white">{item.term}</h3>
                    <Badge>{item.category}</Badge>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-300">{item.short}</p>
                </div>
                <div className="mt-3 border-t border-white/10 pt-2.5 text-xs text-neutral-400">
                  <span className="font-semibold uppercase tracking-[0.15em] text-white">Greenstone: </span>
                  {item.context}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'flashcards' && (
        <div className="mx-auto max-w-2xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-neutral-400">
              <span>Card {activeDeck.length ? safeIdx + 1 : 0} / {activeDeck.length}</span>
              <span>·</span>
              <span className="text-white">{knownCount} Mastered</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => { setReviewMissedOnly((r) => !r); setCardIdx(0); setFlipped(false); }}
                className={`border px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.16em] ${reviewMissedOnly ? 'border-white bg-white text-black' : 'border-white/25 text-neutral-300 hover:border-white'}`}
              >
                {reviewMissedOnly ? 'Showing Unmastered Only' : 'Filter Unmastered'}
              </button>
              <button type="button" onClick={shuffleDeck} className="btn-ghost !px-3 !py-1.5 text-[11px]">
                <Shuffle className="h-3.5 w-3.5" /> Shuffle
              </button>
              <button type="button" onClick={() => { setKnown({}); setReviewMissedOnly(false); setCardIdx(0); setFlipped(false); }} className="btn-ghost !px-3 !py-1.5 text-[11px]">
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>
          </div>

          {!currentCard ? (
            <div className="card p-10 text-center space-y-3">
              <CheckCircle2 className="mx-auto h-8 w-8 text-white" />
              <div className="text-lg font-semibold">You mastered every card in this category!</div>
              <button className="btn-primary" onClick={() => { setKnown({}); setReviewMissedOnly(false); setCardIdx(0); }}>Start Over</button>
            </div>
          ) : (
            <>
              {/* Interactive Flip Card */}
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="card flex min-h-[280px] w-full flex-col items-center justify-center p-8 text-center transition hover:border-white"
              >
                <div className="mb-4 flex items-center gap-2">
                  <Badge>{currentCard.category}</Badge>
                  <Badge>{flipped ? 'Answer' : 'Term'}</Badge>
                </div>

                {!flipped ? (
                  <>
                    <div className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">{currentCard.term}</div>
                    <div className="mt-6 flex items-center gap-1.5 text-[11px] uppercase tracking-[0.22em] text-neutral-500">
                      <RotateCw className="h-3.5 w-3.5" /> Click card to reveal definition
                    </div>
                  </>
                ) : (
                  <div className="space-y-4">
                    <div className="text-base font-medium leading-relaxed text-white sm:text-lg">{currentCard.short}</div>
                    <div className="border-t border-white/15 pt-3 text-xs leading-relaxed text-neutral-400">
                      <span className="font-semibold uppercase tracking-[0.15em] text-white">At Greenstone: </span>
                      {currentCard.context}
                    </div>
                  </div>
                )}
              </button>

              {/* Self-grade buttons */}
              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={() => markCard(false)} className="btn-ghost py-3">
                  <RotateCcw className="h-4 w-4" /> Study Again
                </button>
                <button type="button" onClick={() => markCard(true)} className="btn-primary py-3">
                  <CheckCircle2 className="h-4 w-4" /> Got It
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
