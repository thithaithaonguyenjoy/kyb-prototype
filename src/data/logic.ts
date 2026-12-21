/**
 * KYC rules from the designer (CLAUDE.md "Lifecycle rules"). Every status a screen shows is
 * derived here from the stored state, so the Cases table, the KYC pages and the checklist
 * always agree.
 */
import { STATUS_LABEL, type Row, type Status } from './model';
import { KYC_LABEL, PARTIES, RISK_LABEL, type KycStatus, type Party, type Risk } from './parties';
import { parseDate, startOfToday } from './dates';

// ------------------------------------------------------------------ documents
/** Submission Pending turns into Submission Delayed by itself once the deadline has passed. */
export const autoDelay = (r: Row): Row => {
  if (r.s !== 'pend') return r;
  const dl = parseDate(r.dl);
  return dl && dl < startOfToday() ? { ...r, s: 'delay' } : r;
};

/** Case-level document status (Cases table), from the party's document requirements. */
export const DOC_LABEL: Record<Status, string> = {
  none: 'Not Started', pend: 'Submission Pending', delay: 'Submission Delayed',
  rev: 'Pending Review', rej: 'Rejected', ok: 'Verified',
};
export function docStatus(rows: Row[]): Status {
  const s = new Set(rows.map((r) => r.s).filter((x) => x !== 'none'));
  if (rows.some((r) => r.v.some((v) => v.s === 'rev'))) s.add('rev'); // an older version still waiting for review
  if (!s.size) return 'none';
  // what the case is waiting for, most urgent first
  for (const x of ['delay', 'rej', 'pend', 'rev'] as const) if (s.has(x)) return x;
  return rows.every((r) => r.s === 'ok') ? 'ok' : 'pend';
}

// ------------------------------------------------------------------ case state
export type Ekyc = 'notStarted' | 'pend' | 'progress' | 'done';
export type Aml = 'none' | 'running' | 'done';
export interface CaseState {
  /** individuals only: Not Started → Submission Pending (link sent) → In Progress (link opened) → Completed (Didit returned) */
  ekyc: Ekyc;
  /** AML screening by the third-party provider; it returns the risk score */
  aml: Aml;
  risk?: Risk;
  updatedBy: string; updatedOn: string; requestedBy: string; requestedOn: string;
}

export type Ctx = { docs: Record<string, Row[]>; cases: Record<string, CaseState> };
const rowsOf = (c: Ctx, id: string) => (c.docs[id] ?? []).map(autoDelay);

/**
 * KYC Status of a related party.
 * Individuals follow their eKYC, but are Completed only once eKYC and AML are both done.
 * Corporate shareholders have no eKYC: Completed once all documents are verified and AML is done.
 */
export function kycStatus(c: Ctx, p: Party): KycStatus {
  const cs = c.cases[p.id];
  if (p.type === 'Individual') {
    if (cs.ekyc === 'done') return cs.aml === 'done' ? 'done' : 'progress';
    return cs.ekyc;
  }
  const d = docStatus(rowsOf(c, p.id));
  if (d === 'ok' && cs.aml === 'done') return 'done';
  if (d === 'none' && cs.aml === 'none') return 'notStarted';
  if (d === 'pend' || d === 'delay') return d;
  return 'progress';
}

/**
 * eKYC can be requested only for an individual who has an email address (the link is sent
 * by email) and who hasn't started eKYC yet (Not Started, or Submission Pending to resend).
 * People without an email can't get the link: the button is disabled, never skipped later.
 */
export type EkycBlock = 'notIndividual' | 'noEmail' | 'started' | null;
export function ekycBlock(c: Ctx, p: Party): EkycBlock {
  if (p.type !== 'Individual') return 'notIndividual';
  if (!p.email) return 'noEmail';
  const e = c.cases[p.id].ekyc;
  return e === 'progress' || e === 'done' ? 'started' : null;
}
export const canRequestEkyc = (c: Ctx, p: Party) => ekycBlock(c, p) === null;

/** Risk is only known once the AML provider has returned it. */
export const riskOf = (c: Ctx, id: string): Risk | undefined => (c.cases[id]?.aml === 'done' ? c.cases[id].risk : undefined);

/**
 * Completion checklist: each step is ticked when it is done, in any order.
 * - Review Document: every required document has been reviewed and verified
 * - KYC: individuals, eKYC completed; entity and corporate shareholders, all their related parties' KYC completed
 * - AML Screening: the provider has returned results
 * - Risk Assessment: the provider has returned the risk score
 */
export function checklist(c: Ctx, id: string, party?: Party) {
  const rows = rowsOf(c, id);
  const kids = PARTIES.filter((p) => (party ? p.parent === id : !p.parent));
  return {
    'Review Document': rows.length > 0 && rows.every((r) => r.s === 'ok' && !r.v.some((v) => v.s === 'rev')),
    KYC: party?.type === 'Individual'
      ? c.cases[id].ekyc === 'done'
      : kids.length > 0 && kids.every((p) => kycStatus(c, p) === 'done'),
    'AML Screening': c.cases[id]?.aml === 'done',
    'Risk Assessment': riskOf(c, id) !== undefined,
  };
}

// ------------------------------------------------------------------ filters
/**
 * Filters (Document Requirements and Related KYC Cases). An empty filter shows everything.
 * Selecting **every** option of a filter means the same thing, so it resets to the default:
 * the filter is cleared, as if nothing had been selected.
 */
export const pickFilter = (picked: string[], options: string[]) =>
  options.length > 0 && options.every((o) => picked.includes(o)) ? [] : picked;
const passes = (picked: string[], value?: string) => !picked.length || (value !== undefined && picked.includes(value));
export const isFiltering = (f: object) => Object.values(f).some((x: string[]) => x.length > 0);

/** Document Requirements: Status, Submitted By, Requested By. */
export interface DocFilters { s: string[]; by: string[]; rb: string[] }
export const noDocFilters = (): DocFilters => ({ s: [], by: [], rb: [] });
export const matchDocFilters = (f: DocFilters) => (r: Row) =>
  passes(f.s, STATUS_LABEL[r.s]) && passes(f.by, r.by) && passes(f.rb, r.rb);

/** Related KYC Cases: Party Type, Nationality/Country of Origin, KYC Status, Risk Level. */
export interface CaseFilters { type: string[]; country: string[]; kyc: string[]; risk: string[] }
export const noCaseFilters = (): CaseFilters => ({ type: [], country: [], kyc: [], risk: [] });
export const matchCaseFilters = (f: CaseFilters) =>
  (p: Pick<Party, 'type' | 'country'> & { kyc: KycStatus; risk?: Risk }) =>
    passes(f.type, p.type) && passes(f.country, p.country.name) &&
    passes(f.kyc, KYC_LABEL[p.kyc]) && passes(f.risk, p.risk && RISK_LABEL[p.risk]);

// ------------------------------------------------------------------ upload documents
/**
 * Upload Documents (account manager uploads files on the client's behalf, e.g. received by email).
 * - Accepted files: PDF, PNG or JPG, up to 10 MB each. Other files stay in the list with the reason and are not uploaded.
 * - Each file needs a document type of this party. Verified types are locked (as in the table), and one type takes one file.
 * - Upload is enabled once there is at least one accepted file and every accepted file has a type.
 * - Uploading makes the file the latest version of its type, waiting for review (Pending Review, submitted by You).
 *   An earlier submission stays in the drawer as an older version with its own status: one that was never
 *   reviewed stays Pending Review and is still in the review queue (reviewQueue).
 */
export const UPLOAD_EXT = ['pdf', 'png', 'jpg', 'jpeg'];
export const UPLOAD_MAX = 10 * 1024 * 1024;
export type UploadProblem = 'format' | 'size' | null;
export function uploadProblem(f: { name: string; size: number }): UploadProblem {
  const ext = f.name.split('.').pop()?.toLowerCase() ?? '';
  if (!UPLOAD_EXT.includes(ext)) return 'format';
  return f.size > UPLOAD_MAX ? 'size' : null;
}
export const canUploadTo = (r: Row) => r.s !== 'ok';
export interface UploadItem { uid: string; name: string; size: number; type?: string }
export const uploadReady = (items: UploadItem[]) => {
  const ok = items.filter((i) => !uploadProblem(i));
  return ok.length > 0 && ok.every((i) => !!i.type);
};
export function applyUpload(rows: Row[], typeIds: string[], on: string): Row[] {
  return rows.map((r) => {
    if (!typeIds.includes(r.id) || !canUploadTo(r)) return r;
    const v = [...r.v];
    if (r.s === 'rev' || r.s === 'rej')
      v.unshift({ n: v.length + 1, s: r.s, by: r.by, on: r.on, dl: r.dl, ro: r.ro, rb: r.rb, rvb: r.rvb, rvo: r.rvo, why: r.why });
    return { ...r, v, s: 'rev', by: 'You', on, rvb: '-', rvo: '-', why: undefined };
  });
}

// ------------------------------------------------------------------ review queue
/**
 * What Review Document can show, in table order; within a document type the newest version first.
 * Every submitted document is reviewed on its own status, older versions included: a version that was
 * never reviewed (because a newer one arrived) stays Pending Review and waits in the queue like the rest.
 */
export interface DocRef { id: string; vi?: number }
export const refKey = (d: DocRef) => `${d.id}:${d.vi ?? 'latest'}`;
export const subOf = (rows: Row[], d: DocRef) => {
  const r = rows.find((x) => x.id === d.id);
  return r && (d.vi === undefined ? r : r.v[d.vi]);
};
export const reviewable = (rows: Row[]): DocRef[] => rows.flatMap((r) => [
  ...(r.by && r.by !== '-' ? [{ id: r.id }] : []),
  ...r.v.flatMap((v, vi) => (v.s === 'rev' ? [{ id: r.id, vi }] : [])),
]);
export const reviewQueue = (rows: Row[]) => reviewable(rows).filter((d) => subOf(rows, d)?.s === 'rev');
