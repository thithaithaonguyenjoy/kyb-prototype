import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Renders a list whose items fade in (160ms) when added and fade + collapse (160ms)
 * when removed. No slide, no highlight flash. New items keep the order they are given
 * (Business Documents puts the newest at the bottom).
 */
export function CalmList<T>({ items, keyOf, render, empty, className }: {
  items: T[];
  keyOf: (t: T) => string;
  render: (t: T) => ReactNode;
  empty?: ReactNode;
  className?: string;
}) {
  type Entry = { key: string; item: T; state: 'in' | 'enter' | 'leave' };
  const [entries, setEntries] = useState<Entry[]>(() => items.map((item) => ({ key: keyOf(item), item, state: 'in' })));
  const first = useRef(true);

  useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    setEntries((prev) => {
      const before = new Map(prev.map((e) => [e.key, e]));
      const keys = new Set(items.map(keyOf));
      // follow the new order; items that were not there (or were leaving) fade in
      const next: Entry[] = items.map((item) => {
        const key = keyOf(item);
        const was = before.get(key);
        return { key, item, state: was && was.state !== 'leave' ? was.state : 'enter' };
      });
      // removed items stay where they were while they fade and collapse
      prev.forEach((e, i) => {
        if (!keys.has(e.key)) next.splice(Math.min(i, next.length), 0, { ...e, state: 'leave' });
      });
      return next;
    });
    // items is the source of truth; keyOf is stable per list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  useLayoutEffect(() => {
    if (!entries.some((e) => e.state === 'leave')) return;
    const t = window.setTimeout(() => setEntries((p) => p.filter((e) => e.state !== 'leave')), 170);
    return () => window.clearTimeout(t);
  }, [entries]);

  if (!entries.length) return <>{empty}</>;
  return (
    <div className={className}>
      {entries.map((e) => (
        <LeavingBox key={e.key} state={e.state}>{render(e.item)}</LeavingBox>
      ))}
    </div>
  );
}

function LeavingBox({ state, children }: { state: 'in' | 'enter' | 'leave'; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [leaving, setLeaving] = useState(false);
  useLayoutEffect(() => {
    if (state !== 'leave' || !ref.current) return;
    ref.current.style.maxHeight = `${ref.current.offsetHeight}px`;
    const r = requestAnimationFrame(() => setLeaving(true));
    return () => cancelAnimationFrame(r);
  }, [state]);
  useLayoutEffect(() => {
    if (state === 'enter' && ref.current) ref.current.scrollIntoView({ block: 'nearest' });
  }, [state]);
  return (
    <div ref={ref} className={`calm-item${state === 'enter' ? ' calm-item-enter' : ''}${leaving ? ' is-leaving' : ''}`}>
      {children}
    </div>
  );
}
