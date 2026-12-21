import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type SetStateAction } from 'react';
import { App } from 'antd';
import { catalog0, rows0, matchFilters, WHY, hasDocs, type DocType, type Filters, type Row } from './data/model';
import { ENTITY_ID, PARTIES, cases0, partyOf, partyRows0, type Party } from './data/parties';
import { autoDelay, canRequestEkyc, checklist, docStatus, kycStatus, riskOf, type CaseState, type Ctx } from './data/logic';
import { rel, today } from './data/dates';

/** Where the user is: the entity page (tabs Cases / Documents) or one related party's KYC page. */
export type View = { party: string; tab: 'cases' | 'docs' };

const parseHash = (): View => {
  const m = window.location.hash.match(/^#\/party\/([\w-]+)(?:\/(cases|docs))?/);
  if (m && partyOf(m[1])) return { party: m[1], tab: (m[2] as View['tab']) || 'cases' };
  const t = window.location.hash.match(/^#\/(cases|docs)/);
  return { party: ENTITY_ID, tab: (t?.[1] as View['tab']) || 'docs' };
};
const toHash = (v: View) => (v.party === ENTITY_ID ? `#/${v.tab}` : `#/party/${v.party}/${v.tab}`);

const allRows0 = () => ({ [ENTITY_ID]: rows0(), ...partyRows0() });
const noFilters = (): Filters => ({ s: [], by: [], rb: [] });
export const nameOf = (id: string) => partyOf(id)?.name ?? 'Athr Corporate Services PTE. LTD.';

/** Request documents: Not Started → Submission Pending. A re-request keeps the old submission as a version. */
export function applyRequest(rows: Row[], ids: string[], dl: string): Row[] {
  const now = today();
  const next: Row[] = rows.map((r) => ({ ...r, v: [...r.v] }));
  ids.forEach((id) => {
    let r = next.find((x) => x.id === id);
    if (!r) { r = { id, s: 'none', by: '-', on: '-', dl: '-', ro: '-', rb: '-', rvb: '-', rvo: '-', v: [] }; next.push(r); }
    if (hasDocs(r)) {
      r.v.unshift({ n: r.v.length + 1, s: r.s === 'ok' ? 'ok' : 'rej', by: r.by, on: r.on, dl: r.dl, ro: r.ro, rb: r.rb,
        rvb: r.rvb === '-' ? 'Vicky' : r.rvb, rvo: r.rvo === '-' ? now : r.rvo, why: r.why || WHY[1] });
    }
    Object.assign(r, { s: 'pend', dl, ro: now, rb: 'You', by: '-', on: '-', rvb: '-', rvo: '-', why: undefined });
  });
  return next;
}

/**
 * Prototype state shared by every flow, kept in memory.
 * Documents and case state (eKYC, AML, risk) are kept per party; every status a screen
 * shows is derived from them in data/logic.ts.
 */
function useKybState() {
  const [catalog, setCatalog] = useState<DocType[]>(catalog0);
  const [docs, setDocs] = useState<Record<string, Row[]>>(allRows0);
  const [cases, setCases] = useState<Record<string, CaseState>>(cases0);
  const [view, setView] = useState<View>(parseHash);
  const [picked, setPicked] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [filters, setFilters] = useState<Filters>(noFilters);
  const [fresh, setFresh] = useState<string[]>([]);
  const [casePicked, setCasePicked] = useState<string[]>([]);
  const timers = useRef(new Set<number>());
  const { notification } = App.useApp();

  const party = view.party;
  const partyInfo: Party | undefined = partyOf(party);
  const ctx: Ctx = useMemo(() => ({ docs, cases }), [docs, cases]);

  /** Notification component from the design system (bottom-left, 24px icon, 16/24 title). */
  const toast = useCallback(
    (title: string, description: string, type: 'success' | 'error' | 'info' = 'success') =>
      notification[type]({ title, description, placement: 'bottomLeft', duration: 4.5 }),
    [notification],
  );
  const later = (ms: number, fn: () => void) => {
    const t = window.setTimeout(() => { timers.current.delete(t); fn(); }, ms);
    timers.current.add(t);
  };

  // ---------------------------------------------------------------- case state
  const patchCase = useCallback((id: string, p: Partial<CaseState>) =>
    setCases((c) => ({ ...c, [id]: { ...c[id], ...p } })), []);
  const touch = useCallback((ids: string[], requested = false) => setCases((c) => {
    const n = { ...c };
    ids.forEach((id) => { n[id] = { ...n[id], updatedBy: 'You', updatedOn: today(), ...(requested ? { requestedBy: 'You', requestedOn: today() } : {}) }; });
    return n;
  }), []);

  /** Documents of a party, with Submission Delayed applied once the deadline has passed. */
  const docsOf = useCallback((id: string) => (docs[id] ?? []).map(autoDelay), [docs]);
  const setDocsFor = useCallback((id: string, u: SetStateAction<Row[]>) => {
    setDocs((d) => ({ ...d, [id]: typeof u === 'function' ? u(d[id] ?? []) : u }));
    touch([id]);
  }, [touch]);
  const rows = docsOf(party);
  const setRows = useCallback((u: SetStateAction<Row[]>) => setDocsFor(party, u), [party, setDocsFor]);

  /**
   * AML screening by the third-party provider. It is triggered when a Request Information is
   * created; a few seconds later the provider returns results and the risk score.
   */
  const amlTimers = useRef(new Map<string, number>());
  const amlReturn = (ids: string[]) => {
    ids.forEach((id) => { window.clearTimeout(amlTimers.current.get(id)); amlTimers.current.delete(id); });
    setCases((c) => {
      const n = { ...c };
      ids.forEach((id) => { n[id] = { ...n[id], aml: 'done', risk: partyOf(id)?.riskIfScreened ?? 'low', updatedBy: 'AML provider', updatedOn: today() }; });
      return n;
    });
    toast('AML screening results received', ids.length === 1 ? `Results and a risk score are back for ${nameOf(ids[0])}.` : `Results and risk scores are back for ${ids.length} parties.`, 'info');
  };
  const runAml = (ids: string[]) => {
    if (!ids.length) return;
    setCases((c) => { const n = { ...c }; ids.forEach((id) => { n[id] = { ...n[id], aml: 'running', risk: undefined }; }); return n; });
    const t = window.setTimeout(() => amlReturn(ids.filter((id) => amlTimers.current.get(id) === t)), 4000);
    ids.forEach((id) => amlTimers.current.set(id, t));
  };

  /** Request Information: documents go to Submission Pending for each party. */
  const requestDocs = (byParty: Record<string, string[]>, dl: string) => {
    const ids = Object.keys(byParty).filter((id) => byParty[id].length);
    setDocs((d) => { const n = { ...d }; ids.forEach((id) => { n[id] = applyRequest(n[id] ?? [], byParty[id], dl); }); return n; });
    touch(Object.keys(byParty), true);
  };

  /** Request eKYC: sends the link (Not Started → Submission Pending). Returns who got it. */
  const requestEkyc = (ids: string[]) => {
    const sent = ids.map(partyOf).filter((p): p is Party => !!p && canRequestEkyc(ctx, p));
    setCases((c) => { const n = { ...c }; sent.forEach((p) => { n[p.id] = { ...n[p.id], ekyc: 'pend', updatedBy: 'You', updatedOn: today(), requestedBy: 'You', requestedOn: today() }; }); return n; });
    return sent;
  };

  // ---------------------------------------------------------------- simulation (what the client and providers do)
  const simulate = {
    /** the client uploads every document that is still waiting: → Pending Review */
    clientSubmits: (id: string) => {
      const who = partyOf(id)?.email ?? 'Client';
      setDocsFor(id, (rs) => rs.map(autoDelay).map((r) => (r.s === 'pend' || r.s === 'delay' ? { ...r, s: 'rev', by: who, on: today() } : r)));
    },
    /** move the deadline of pending requests into the past: they turn into Submission Delayed */
    deadlinePasses: (id: string) => setDocsFor(id, (rs) => rs.map((r) => (r.s === 'pend' ? { ...r, dl: rel(-1) } : r))),
    /** the client opens the eKYC link: → In Progress */
    ekycOpened: (id: string) => { patchCase(id, { ekyc: 'progress' }); touch([id]); },
    /** the client finishes eKYC and Didit returns the result (AML is not part of eKYC: it starts with Request Information) */
    ekycFinished: (id: string) => {
      toast('Waiting for Didit', `${nameOf(id)} finished eKYC. Didit is checking the ID, liveness and face match.`, 'info');
      later(2000, () => {
        setCases((c) => ({ ...c, [id]: { ...c[id], ekyc: 'done', updatedBy: 'Didit', updatedOn: today() } }));
        toast('eKYC result received', `Didit returned the eKYC result for ${nameOf(id)}.`);
      });
    },
    /** the AML provider returns its results now instead of in a few seconds */
    amlReturnsNow: (id: string) => amlReturn([id]),
  };

  // ---------------------------------------------------------------- derived
  const kycOf = useCallback((p: Party) => kycStatus(ctx, p), [ctx]);
  const docStatusOf = useCallback((id: string) => docStatus(docsOf(id)), [docsOf]);
  const riskFor = useCallback((id: string) => riskOf(ctx, id), [ctx]);
  const checklistOf = useCallback((id: string) => checklist(ctx, id, partyOf(id)), [ctx]);
  const ekycAllowed = useCallback((p: Party) => canRequestEkyc(ctx, p), [ctx]);

  // ---------------------------------------------------------------- navigation
  useEffect(() => {
    const on = () => setView(parseHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  // table selection, filters and expanded rows belong to one page
  useEffect(() => {
    setPicked([]); setExpanded([]); setFilters(noFilters()); setFresh([]); setCasePicked([]);
    window.scrollTo({ top: 0 });
  }, [party]);

  const go = useCallback((v: Partial<View>) => {
    const next = { party: v.party ?? party, tab: v.tab ?? (v.party && v.party !== party ? 'cases' : view.tab) } as View;
    if (toHash(next) !== window.location.hash) window.location.hash = toHash(next);
    setView(next);
  }, [party, view.tab]);

  const typeOf = useCallback((id: string) => catalog.find((t) => t.id === id)!, [catalog]);
  const match = useMemo(() => matchFilters(filters), [filters]);
  const filtering = filters.s.length + filters.by.length + filters.rb.length > 0;

  const reset = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current.clear();
    amlTimers.current.forEach((t) => window.clearTimeout(t));
    amlTimers.current.clear();
    setCatalog(catalog0());
    setDocs(allRows0());
    setCases(cases0());
    setPicked([]); setExpanded([]); setFilters(noFilters()); setFresh([]); setCasePicked([]);
    go({ party: ENTITY_ID, tab: 'docs' });
    toast('Prototype reset', 'Everything is back to its starting state.');
  };

  return {
    catalog, setCatalog, rows, setRows, picked, setPicked, expanded, setExpanded,
    filters, setFilters, fresh, setFresh,
    view, go, party, partyInfo, casePicked, setCasePicked,
    cases, docsOf, requestDocs, requestEkyc, runAml, simulate, touch,
    kycOf, docStatusOf, riskFor, checklistOf, ekycAllowed,
    typeOf, match, filtering, toast, reset,
    allParties: PARTIES,
  };
}

export type Kyb = ReturnType<typeof useKybState>;
const KybCtx = createContext<Kyb | null>(null);

export function KybProvider({ children }: { children: ReactNode }) {
  const value = useKybState();
  return <KybCtx.Provider value={value}>{children}</KybCtx.Provider>;
}

export const useKyb = () => {
  const v = useContext(KybCtx);
  if (!v) throw new Error('useKyb must be used inside KybProvider');
  return v;
};
