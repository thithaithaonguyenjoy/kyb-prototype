/**
 * KYC rules from the designer (CLAUDE.md "Lifecycle rules"). Every status a screen shows is
 * derived here from the stored state, so the Cases table, the KYC pages and the checklist
 * always agree.
 */
import type { Row, Status } from './model';
import { PARTIES, type KycStatus, type Party, type Risk } from './parties';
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
    'Review Document': rows.length > 0 && rows.every((r) => r.s === 'ok'),
    KYC: party?.type === 'Individual'
      ? c.cases[id].ekyc === 'done'
      : kids.length > 0 && kids.every((p) => kycStatus(c, p) === 'done'),
    'AML Screening': c.cases[id]?.aml === 'done',
    'Risk Assessment': riskOf(c, id) !== undefined,
  };
}
