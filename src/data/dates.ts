/** Dates in the prototype are DD/MM/YYYY strings; sample data is relative to today. */
const pad = (n: number) => String(n).padStart(2, '0');
export const fmtDate = (d: Date) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
/** today + n days, as DD/MM/YYYY (sample data is relative to today) */
export const rel = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return fmtDate(d); };
export const today = () => rel(0);
export const parseDate = (s: string) => {
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null;
};
export const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

