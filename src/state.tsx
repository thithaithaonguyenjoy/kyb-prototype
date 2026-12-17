import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { App } from 'antd';
import { catalog0, rows0, matchFilters, type DocType, type Filters, type Row } from './data/model';

/** Prototype state shared by every flow. Kept in memory; "Reset prototype" restores it. */
function useKybState() {
  const [catalog, setCatalog] = useState<DocType[]>(catalog0);
  const [rows, setRows] = useState<Row[]>(rows0);
  const [picked, setPicked] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [filters, setFilters] = useState<Filters>({ s: [], by: [], rb: [] });
  const [fresh, setFresh] = useState<string[]>([]);
  const [screenNote, setScreenNote] = useState('No screening has been run for this entity');
  const { notification } = App.useApp();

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
    setRows(rows0());
    setPicked([]);
    setExpanded([]);
    setFilters({ s: [], by: [], rb: [] });
    setFresh([]);
    setScreenNote('No screening has been run for this entity');
    toast('Prototype reset', 'Everything is back to its starting state.');
  };

  return {
    catalog, setCatalog, rows, setRows, picked, setPicked, expanded, setExpanded,
    filters, setFilters, fresh, setFresh, screenNote, setScreenNote,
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
