import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode, type SetStateAction } from 'react';
import { App } from 'antd';
import { catalog0, rows0, matchFilters, type DocType, type Filters, type Row } from './data/model';
import { ENTITY_ID, partyOf, partyRows0, type Party } from './data/parties';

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

/**
 * Prototype state shared by every flow, kept in memory. Document state is kept per party:
 * the table, drawers and review modal always work on the party whose page is open.
 */
function useKybState() {
  const [catalog, setCatalog] = useState<DocType[]>(catalog0);
  const [docs, setDocs] = useState<Record<string, Row[]>>(allRows0);
  const [view, setView] = useState<View>(parseHash);
  const [picked, setPicked] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [filters, setFilters] = useState<Filters>(noFilters);
  const [fresh, setFresh] = useState<string[]>([]);
  const [screenNote, setScreenNote] = useState('AML screening has been run for this entity');
  const [casePicked, setCasePicked] = useState<string[]>([]);
  const { notification } = App.useApp();

  const party = view.party;
  const partyInfo: Party | undefined = partyOf(party);
  const rows = docs[party] ?? [];
  const setRows = useCallback((u: SetStateAction<Row[]>) => {
    setDocs((d) => ({ ...d, [party]: typeof u === 'function' ? u(d[party] ?? []) : u }));
  }, [party]);

  // the browser Back button moves between KYC pages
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

  /** Notification component from the design system (bottom-left, 24px icon, 16/24 title). */
  const toast = useCallback(
    (title: string, description: string, type: 'success' | 'error' = 'success') =>
      notification[type]({ title, description, placement: 'bottomLeft', duration: 4.5 }),
    [notification],
  );

  const reset = () => {
    setCatalog(catalog0());
    setDocs(allRows0());
    setPicked([]); setExpanded([]); setFilters(noFilters()); setFresh([]); setCasePicked([]);
    setScreenNote('AML screening has been run for this entity');
    go({ party: ENTITY_ID, tab: 'docs' });
    toast('Prototype reset', 'Everything is back to its starting state.');
  };

  return {
    catalog, setCatalog, rows, setRows, picked, setPicked, expanded, setExpanded,
    filters, setFilters, fresh, setFresh, screenNote, setScreenNote,
    view, go, party, partyInfo, casePicked, setCasePicked,
    typeOf, match, filtering, toast, reset,
  };
}

export type Kyb = ReturnType<typeof useKybState>;
const Ctx = createContext<Kyb | null>(null);

export function KybProvider({ children }: { children: ReactNode }) {
  const value = useKybState();
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useKyb = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error('useKyb must be used inside KybProvider');
  return v;
};
