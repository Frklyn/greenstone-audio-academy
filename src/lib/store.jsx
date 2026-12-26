import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { storage } from './storage';
import { buildDefaultProfiles, GREENSTONE_PROFILE_ID, KIDS_PROFILE_ID } from '../data/defaultProfiles';
import curriculum from '../data/curriculum.json';
import kidsCurriculum from '../data/kids-curriculum.json';

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const DEFAULT_CONFIG = {
  adminPin: 'MORESUBS911',
  passMark: curriculum.passMark,
  questionsPerQuiz: curriculum.questionsPerQuiz,
  unlockAll: false,
  inviteCodes: {
    m2: 'GS-CONSOLE',
    m6: 'GS-DANTE',
    m7: 'GS-TRACKS',
  },
  ai: {
    enabled: false,
    endpoint: '',
    mode: 'quick',
    // Seed values only — admins change these in Admin → AI settings. The UI reads config, never literals.
    quickModel: 'gemini-flash-latest',
    detailedModel: 'gemini-pro-latest',
    modelOptions: ['gemini-flash-latest', 'gemini-pro-latest'],
  },
};

export const DEFAULT_VIDEO = {
  icloudUrl: 'https://photos.icloud.com/shared/album/08aXXsM_Di3FNS5DQT8k5yyYQ',
  embedUrl: '',
  title: 'What not to do',
  transcript: '',
  notes: '',
  rules: [],
  published: false,
  updatedAt: null,
};

function initialState() {
  return {
    version: 1,
    users: [],
    session: null, // { userId, role: 'volunteer' | 'admin' }
    profiles: buildDefaultProfiles(),
    defaultProfileId: GREENSTONE_PROFILE_ID,
    activeProfileByUser: {},
    attempts: [],
    loginLog: [], // { id, userId, name, email, role, at }
    invites: {}, // `${userId}|${moduleId}` -> true
    moduleOverrides: {}, // `${userId}|${moduleId}` -> true (or `${userId}|*` -> true)
    lessonViews: {}, // `${userId}|${profileId}|${lessonId}` -> iso
    exercises: {}, // `${userId}|${profileId}|${exerciseId}` -> { at, score }
    ruleAcks: {}, // `${userId}|${ruleId}` -> iso
    config: DEFAULT_CONFIG,
    video: DEFAULT_VIDEO,
  };
}

const Ctx = createContext(null);

export function StoreProvider({ children }) {
  const [state, setState] = useState(null);
  const loaded = useRef(false);

  useEffect(() => {
    storage.load().then((s) => {
      const base = initialState();
      const merged = s ? { ...base, ...s, loginLog: s.loginLog || [], invites: { ...(s.invites || {}) }, moduleOverrides: { ...(s.moduleOverrides || {}) }, config: { ...base.config, ...s.config, adminPin: s.config?.adminPin === 'greenstone' ? DEFAULT_CONFIG.adminPin : (s.config?.adminPin || DEFAULT_CONFIG.adminPin), inviteCodes: { ...base.config.inviteCodes, ...(s.config?.inviteCodes || {}) }, ai: { ...base.config.ai, ...(s.config?.ai || {}) } }, video: { ...base.video, ...s.video } } : base;
      // Ensure the Kids Church section profile exists even for returning localStorage users
      if (!merged.profiles.some((p) => p.id === KIDS_PROFILE_ID)) {
        const kidsDef = base.profiles.find((p) => p.id === KIDS_PROFILE_ID);
        if (kidsDef) merged.profiles = [merged.profiles[0], kidsDef, ...merged.profiles.slice(1)];
      }
      // Ensure Auditorium profile carries section='auditorium'
      merged.profiles = merged.profiles.map((p) => (p.id === GREENSTONE_PROFILE_ID && !p.section ? { ...p, section: 'auditorium' } : p));
      setState(merged);
      loaded.current = true;
    });
  }, []);

  useEffect(() => { if (loaded.current && state) storage.save(state); }, [state]);

  const update = useCallback((fn) => setState((s) => ({ ...s, ...fn(s) })), []);

  const api = useMemo(() => {
    if (!state) return null;
    const session = state.session;
    const user = session && state.users.find((u) => u.id === session.userId);
    const activeProfileId = (user && state.activeProfileByUser[user.id]) || state.defaultProfileId;
    const profile = state.profiles.find((p) => p.id === activeProfileId) || state.profiles[0];

    const k = (...parts) => parts.join('|');
    const attemptsFor = (userId, profileId, moduleId) =>
      state.attempts.filter((a) => a.userId === userId && a.profileId === profileId && (!moduleId || a.moduleId === moduleId));
    const bestPct = (userId, profileId, moduleId) => {
      const a = attemptsFor(userId, profileId, moduleId);
      return a.length ? Math.max(...a.map((x) => x.pct)) : null;
    };
    const passed = (userId, profileId, moduleId) => (bestPct(userId, profileId, moduleId) ?? 0) >= state.config.passMark;

    const activeCurriculum = profile?.section === 'kids' ? kidsCurriculum : curriculum;
    const modules = [...activeCurriculum.modules].sort((a, b) => a.order - b.order);
    const hasOverride = (userId, moduleId) =>
      !!state.moduleOverrides?.[k(userId, moduleId)] || !!state.moduleOverrides?.[k(userId, '*')];
    const hasInvite = (userId, moduleId) => {
      if (session?.role === 'admin') return true;
      return !!state.invites?.[k(userId, moduleId)] || hasOverride(userId, moduleId);
    };
    const isUnlocked = (userId, profileId, moduleId) => {
      const mod = modules.find((m) => m.id === moduleId);
      if (!mod) return false;
      const targetUser = state.users.find((u) => u.id === userId);
      if (session?.role === 'admin' || targetUser?.isAdmin) return true;
      if (hasOverride(userId, moduleId)) return true;
      if (mod.inviteOnly) return hasInvite(userId, moduleId);
      if (mod.optional) return true;
      if (state.config.unlockAll) return true;
      const standard = modules.filter((m) => !m.inviteOnly && !m.optional);
      const idx = standard.findIndex((m) => m.id === moduleId);
      if (idx <= 0) return true;
      return passed(userId, profileId, standard[idx - 1].id);
    };
    /** If the last attempt failed and the module has a remedial lesson not yet reviewed since → gate the retry. */
    const remedialPending = (userId, profileId, moduleId) => {
      const mod = modules.find((m) => m.id === moduleId);
      if (!mod?.remedial) return null;
      const a = attemptsFor(userId, profileId, moduleId);
      const last = a[a.length - 1];
      if (!last || last.passed) return null;
      const viewed = state.lessonViews[k(userId, profileId, mod.remedial.lessonId)];
      if (viewed && viewed > last.at) return null;
      return mod.remedial;
    };
    const missedIds = (userId, profileId, moduleId) => {
      const set = new Set();
      attemptsFor(userId, profileId, moduleId).forEach((a) => a.answers.forEach((x) => (x.correct ? set.delete(x.qid) : set.add(x.qid))));
      return [...set];
    };
    const seenIds = (userId, profileId, moduleId) => {
      // Ordered from oldest to most recent so quizEngine can avoid recent repeats
      const map = new Map();
      attemptsFor(userId, profileId, moduleId).forEach((a, idx) => a.answers.forEach((x) => map.set(x.qid, idx)));
      return [...map.entries()].sort((a, b) => a[1] - b[1]).map(([id]) => id);
    };
    const weakTags = (userId, profileId) => {
      const tally = {};
      attemptsFor(userId, profileId).forEach((a) => a.answers.forEach((x) => (x.tags || []).forEach((t) => {
        tally[t] = tally[t] || { t, wrong: 0, total: 0 }; tally[t].total++; if (!x.correct) tally[t].wrong++;
      })));
      return Object.values(tally).filter((x) => x.wrong > 0).sort((a, b) => b.wrong / b.total - a.wrong / a.total);
    };

    return {
      state, user, session, profile, modules, curriculum,
      attemptsFor, bestPct, passed, hasInvite, hasOverride, isUnlocked, remedialPending, missedIds, seenIds, weakTags,
      redeemInvite(moduleId, code) {
        if (!user) return false;
        const expected = (state.config.inviteCodes?.[moduleId] || '').trim().toUpperCase();
        if (!expected || code.trim().toUpperCase() !== expected) return false;
        update((s) => ({ invites: { ...(s.invites || {}), [k(user.id, moduleId)]: true } }));
        return true;
      },
      toggleInvite(userId, moduleId) {
        update((s) => {
          const invites = { ...(s.invites || {}) };
          const key = k(userId, moduleId);
          if (invites[key]) delete invites[key];
          else invites[key] = true;
          return { invites };
        });
      },
      toggleModuleOverride(userId, moduleId) {
        update((s) => {
          const moduleOverrides = { ...(s.moduleOverrides || {}) };
          const key = k(userId, moduleId);
          if (moduleOverrides[key]) delete moduleOverrides[key];
          else moduleOverrides[key] = true;
          return { moduleOverrides };
        });
      },
      toggleUserAdmin(userId) {
        update((s) => ({
          users: s.users.map((u) => (u.id === userId && u.id !== 'admin' ? { ...u, isAdmin: !u.isAdmin } : u)),
        }));
      },
      addAdminUser(name, email) {
        const em = email.trim().toLowerCase();
        if (!em) return;
        const now = new Date().toISOString();
        update((s) => {
          const exists = s.users.find((x) => x.email === em);
          const users = exists
            ? s.users.map((x) => (x.email === em ? { ...x, name: name.trim() || x.name, isAdmin: true } : x))
            : [...s.users, { id: uid(), name: name.trim() || em.split('@')[0], email: em, isAdmin: true, createdAt: now, lastLogin: null, loginCount: 0 }];
          return { users };
        });
      },
      login(name, email) {
        const em = email.trim().toLowerCase();
        const now = new Date().toISOString();
        update((s) => {
          let u = s.users.find((x) => x.email === em);
          const users = u
            ? s.users.map((x) => (x.email === em ? { ...x, name: name.trim() || x.name, lastLogin: now, loginCount: (x.loginCount || 0) + 1 } : x))
            : [...s.users, (u = { id: uid(), name: name.trim(), email: em, isAdmin: false, createdAt: now, lastLogin: now, loginCount: 1 })];
          const updatedUser = users.find((x) => x.email === em) || u;
          const role = updatedUser.isAdmin ? 'admin' : 'volunteer';
          const loginLog = [{ id: uid(), userId: updatedUser.id, name: updatedUser.name, email: updatedUser.email, role, at: now }, ...(s.loginLog || [])].slice(0, 100);
          return { users, loginLog, session: { userId: updatedUser.id, role } };
        });
      },
      adminLogin(pin) {
        if (pin !== state.config.adminPin) return false;
        const now = new Date().toISOString();
        update((s) => {
          let u = s.users.find((x) => x.email === 'admin@local');
          const users = u
            ? s.users.map((x) => (x.email === 'admin@local' ? { ...x, lastLogin: now, loginCount: (x.loginCount || 0) + 1 } : x))
            : [...s.users, (u = { id: 'admin', name: 'Admin', email: 'admin@local', isAdmin: true, createdAt: now, lastLogin: now, loginCount: 1 })];
          const loginLog = [{ id: uid(), userId: 'admin', name: 'Admin', email: 'admin@local', role: 'admin', at: now }, ...(s.loginLog || [])].slice(0, 100);
          return { users, loginLog, session: { userId: 'admin', role: 'admin' } };
        });
        return true;
      },
      logout() { update(() => ({ session: null })); },
      setActiveProfile(profileId) {
        if (!user) return;
        update((s) => ({ activeProfileByUser: { ...s.activeProfileByUser, [user.id]: profileId } }));
      },
      markLesson(lessonId) {
        if (!user) return;
        update((s) => ({ lessonViews: { ...s.lessonViews, [k(user.id, profile.id, lessonId)]: new Date().toISOString() } }));
      },
      lessonViewed(lessonId) { return user ? !!state.lessonViews[k(user.id, profile.id, lessonId)] : false; },
      recordExercise(exerciseId, score) {
        if (!user) return;
        update((s) => ({ exercises: { ...s.exercises, [k(user.id, profile.id, exerciseId)]: { at: new Date().toISOString(), score } } }));
      },
      exerciseResult(exerciseId) { return user ? state.exercises[k(user.id, profile.id, exerciseId)] : null; },
      recordAttempt(moduleId, answers) {
        if (!user) return null;
        const correct = answers.filter((a) => a.correct).length;
        const pct = answers.length ? correct / answers.length : 0;
        const attempt = { id: uid(), userId: user.id, profileId: profile.id, moduleId, score: correct, total: answers.length, pct, passed: pct >= state.config.passMark, answers, at: new Date().toISOString() };
        update((s) => ({ attempts: [...s.attempts, attempt] }));
        return attempt;
      },
      ackRule(ruleId, val) {
        if (!user) return;
        update((s) => { const ruleAcks = { ...s.ruleAcks }; if (val) ruleAcks[k(user.id, ruleId)] = new Date().toISOString(); else delete ruleAcks[k(user.id, ruleId)]; return { ruleAcks }; });
      },
      ruleAcked(ruleId) { return user ? !!state.ruleAcks[k(user.id, ruleId)] : false; },
      // ---- admin ----
      saveProfile(p) {
        update((s) => {
          const exists = s.profiles.some((x) => x.id === p.id);
          const np = { ...p, updatedAt: new Date().toISOString() };
          return { profiles: exists ? s.profiles.map((x) => (x.id === p.id ? np : x)) : [...s.profiles, np] };
        });
      },
      cloneProfile(id) {
        const src = state.profiles.find((p) => p.id === id);
        if (!src) return null;
        const copy = { ...JSON.parse(JSON.stringify(src)), id: `profile-${uid()}`, name: `${src.name} (copy)`, kind: 'custom' };
        update((s) => ({ profiles: [...s.profiles, copy] }));
        return copy.id;
      },
      deleteProfile(id) {
        if (id === state.defaultProfileId) return;
        update((s) => ({ profiles: s.profiles.filter((p) => p.id !== id) }));
      },
      setDefaultProfile(id) { update(() => ({ defaultProfileId: id })); },
      resetProfileToPdf(id) {
        const fresh = buildDefaultProfiles().find((p) => p.id === id);
        if (fresh) update((s) => ({ profiles: s.profiles.map((p) => (p.id === id ? fresh : p)) }));
      },
      setConfig(patch) { update((s) => ({ config: { ...s.config, ...patch, inviteCodes: { ...s.config.inviteCodes, ...(patch.inviteCodes || {}) }, ai: { ...s.config.ai, ...(patch.ai || {}) } } })); },
      setVideo(patch) { update((s) => ({ video: { ...s.video, ...patch, updatedAt: new Date().toISOString() } })); },
      deleteUser(id) { update((s) => ({ users: s.users.filter((u) => u.id !== id), attempts: s.attempts.filter((a) => a.userId !== id) })); },
      async resetAll() { await storage.reset(); setState(initialState()); },
    };
  }, [state, update]);

  if (!api) return <div className="grid h-screen place-items-center text-slate-400">Loading…</div>;
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);
