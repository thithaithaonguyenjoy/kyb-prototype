/**
 * Sample data and domain model.
 * A document type is a drawer on a shelf: every submitted document is a version
 * stored in it, including the latest one (CLAUDE.md, "Domain model").
 */

export type Party = 'Corporate' | 'Individual';
export type Status = 'none' | 'pend' | 'delay' | 'rev' | 'rej' | 'ok';

export const STATUS_LABEL: Record<Status, string> = {
  none: 'Not Requested',
  pend: 'Submission Pending',
  delay: 'Submission Delayed',
  rev: 'Pending Review',
  rej: 'Rejected',
  ok: 'Verified',
};

export interface DocType {
  id: string;
  name: string;
  d: string;
  party: Party;
  sg: boolean;
  other: boolean;
  active: boolean;
}

/** One submitted document, or the current requirement when it sits on a Row. */
export interface Submission {
  s: Status;
  by: string; // '-' when nothing has been submitted
  on: string;
  dl: string;
  ro: string;
  rb: string;
  rvb: string;
  rvo: string;
  why?: string;
}
export interface Version extends Submission {
  n: number;
}
/** Current requirement per document type; v = earlier versions, newest first. */
export interface Row extends Submission {
  id: string;
  v: Version[];
}

const mk = (id: string, name: string, d: string, party: Party, c: 'sg' | 'other' | 'both' = 'both', active = true): DocType => ({
  id, name, d, party, sg: c !== 'other', other: c !== 'sg', active,
});

export const catalog0 = (): DocType[] => [
  mk('acra', 'ACRA Business Profile', 'Company extract from ACRA, issued in the last 3 months', 'Corporate', 'sg'),
  mk('coi', 'Certificate of Incorporation', 'Issued by the registrar of companies', 'Corporate'),
  mk('rom', 'Register of members', 'Latest version, certified by the company secretary', 'Corporate'),
  mk('rod', 'Register of directors', 'Latest version, certified by the company secretary', 'Corporate'),
  mk('poa', 'Certified proof of address', 'Utility bill or bank letter, issued in the last 3 months', 'Corporate'),
  mk('bank', 'Bank statements (last 6 months)', 'Main operating account', 'Corporate'),
  mk('moa', 'Memorandum & articles of association', 'Including any amendments', 'Corporate'),
  mk('sof', 'Source of funds confirmation', 'Evidence for funds used in this relationship', 'Corporate'),
  mk('lit', 'Written explanation – litigation matter', 'Context on the 2020 commercial dispute', 'Corporate'),
  mk('ubo', 'Ultimate beneficial owner declaration', 'Signed by a director', 'Corporate'),
  mk('pid', 'Passport or national ID', 'Clear colour copy of the photo page', 'Individual'),
  mk('cv', 'Director CV', 'Professional history for the last 10 years', 'Individual'),
  mk('pora', 'Proof of residential address', 'Utility bill or bank letter, issued in the last 3 months', 'Individual'),
  mk('sow', 'Source of wealth declaration', 'How the individual built their wealth', 'Individual'),
  mk('pep', 'PEP self-declaration', 'Politically exposed person status, signed', 'Individual'),
  mk('ar', 'Annual return (pre-2018 format)', 'Replaced by the ACRA Business Profile', 'Corporate', 'sg', false),
  mk('tax', 'Tax residency self-certification (old form)', 'Replaced by the 2024 CRS form', 'Individual', 'both', false),
];

export interface Contact { id: string; name: string; d: string; e: string }
export const CONTACTS: Contact[] = [
  { id: 'me', name: 'Marcus Ellison', d: 'Director', e: 'marcus.ellison@hiddengem.com' },
  { id: 'ab', name: 'Anna Bay', d: 'Shareholder', e: 'anna.bay@hiddengem.com' },
  { id: 'dk', name: 'Daniel Koh', d: 'Shareholder', e: 'daniel.koh@hiddengem.com' },
  { id: 'pn', name: 'Priya Nair', d: 'Director', e: 'priya.nair@hiddengem.com' },
  { id: 'lt', name: 'Leo Tan', d: 'Company secretary', e: 'leo.tan@hiddengem.com' },
];

export interface Corp { id: string; name: string; d: string }
export const CORPS: Corp[] = [
  { id: 'abcd', name: 'ABCD LP', d: '203984391S' },
  { id: 'conroy', name: 'Conroy LLC', d: '201912345K' },
  { id: 'gmk', name: 'Gorczany, Mertz and Kessler', d: '199804567M' },
];
export const CORP_DOCS = [
  { id: 'acra', name: 'ACRA Business Profile' },
  { id: 'coi', name: 'Certificate of Incorporation' },
  { id: 'rom', name: 'Register of members' },
  { id: 'ubo', name: 'Ultimate beneficial owner declaration' },
];

export const WHY = [
  'The submitted PDF was rejected because the text and embedded images are blurry, making the document unreadable. Please re-export or re-scan the file at a higher resolution (minimum 300 DPI) and resubmit.',
  'The document has expired. Please upload a version issued within the last 3 months.',
  'Pages 2 to 4 are missing. Please upload the complete document as a single PDF.',
  'The name on the document does not match the registered entity name. Please upload the document issued to Athr Corporate Services PTE. LTD.',
];

const V = (n: number, by: string, on: string, dl: string, ro: string, rvo: string, why = n): Version => ({
  n, s: 'rej', by, on, dl, ro, rb: 'Vicky', rvb: 'Vicky', rvo, why: WHY[why % WHY.length],
});

export const rows0 = (): Row[] => [
  { id: 'acra', s: 'none', by: '-', on: '-', dl: '-', ro: '-', rb: '-', rvb: '-', rvo: '-', v: [] },
  { id: 'coi', s: 'pend', by: '-', on: '-', dl: '28/04/2026', ro: '14/04/2026', rb: 'Vicky', rvb: '-', rvo: '-', v: [V(2, 'Client', '11/04/2026', '12/04/2026', '02/04/2026', '13/04/2026'), V(1, 'Client', '03/04/2026', '05/04/2026', '28/03/2026', '04/04/2026')] },
  { id: 'rom', s: 'delay', by: '-', on: '-', dl: '21/04/2026', ro: '07/04/2026', rb: 'Vicky', rvb: '-', rvo: '-', v: [V(1, 'huy.nguyen@hiddengem.com', '02/04/2026', '05/04/2026', '25/03/2026', '06/04/2026')] },
  { id: 'rod', s: 'rev', by: 'Client', on: '25/04/2026', dl: '28/04/2026', ro: '14/04/2026', rb: 'Vicky', rvb: '-', rvo: '-', v: [] },
  { id: 'poa', s: 'rev', by: 'Client', on: '24/04/2026', dl: '28/04/2026', ro: '14/04/2026', rb: 'Vicky', rvb: '-', rvo: '-', v: [V(3, 'Client', '12/04/2026', '14/04/2026', '08/04/2026', '13/04/2026'), V(2, 'user@abc.com', '06/04/2026', '07/04/2026', '01/04/2026', '07/04/2026'), V(1, 'Client', '30/03/2026', '31/03/2026', '24/03/2026', '31/03/2026')] },
  { id: 'bank', s: 'rej', by: 'huy.nguyen@hiddengem.com', on: '20/04/2026', dl: '28/04/2026', ro: '14/04/2026', rb: 'Vicky', rvb: 'Vicky', rvo: '21/04/2026', why: WHY[0], v: [V(1, 'huy.nguyen@hiddengem.com', '09/04/2026', '10/04/2026', '03/04/2026', '10/04/2026')] },
  { id: 'moa', s: 'ok', by: 'Client', on: '18/04/2026', dl: '28/04/2026', ro: '10/04/2026', rb: 'Vicky', rvb: 'Vicky', rvo: '19/04/2026', v: [V(1, 'Client', '08/04/2026', '09/04/2026', '02/04/2026', '09/04/2026')] },
];

/** The latest document has been submitted (so there is something to review). */
export const hasDocs = (r: Submission) => !!r.by && r.by !== '-';
/** A type is in use once it has been requested at least once. */
export const inUse = (rows: Row[], id: string) => rows.some((r) => r.id === id && r.s !== 'none');

export const fmt = (d: Date) =>
  `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
export const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export interface Filters { s: string[]; by: string[]; rb: string[] }
export const matchFilters = (f: Filters) => (r: Row) =>
  (!f.s.length || f.s.includes(STATUS_LABEL[r.s])) &&
  (!f.by.length || f.by.includes(r.by)) &&
  (!f.rb.length || f.rb.includes(r.rb));
