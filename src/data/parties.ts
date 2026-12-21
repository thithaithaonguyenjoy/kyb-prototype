/**
 * Related parties of the entity (Cases tab) and their own KYC cases.
 * Sample data follows Figma frames "02 · Cases (KYB)", "03 · KYC — Individual"
 * and "04 · KYC — Corporate shareholder" on page Prototype v2.
 */
import type { Row, Status } from './model';

export type KycStatus = 'notStarted' | 'pend' | 'delay' | 'progress' | 'done';
export type Risk = 'low' | 'medium' | 'high';
export type PartyType = 'Individual' | 'Corporate';

export const KYC_LABEL: Record<KycStatus, string> = {
  notStarted: 'Not Started',
  pend: 'Submission Pending',
  delay: 'Submission Delayed',
  progress: 'In Progress',
  done: 'Completed',
};
export const RISK_LABEL: Record<Risk, string> = { low: 'Low Risk', medium: 'Medium Risk', high: 'High Risk' };
export const RISK_SCORE: Record<Risk, number> = { low: 22, medium: 48, high: 81 };

export interface Party {
  id: string;
  name: string;
  type: PartyType;
  country: { flag: string; name: string };
  position: string;
  /** undefined: no email yet. The design then shows the request status in the Email cell. */
  email?: string;
  /** shown in the Email cell when there is no email (Figma: Submission Pending / Delayed) */
  emailNote?: 'pend' | 'delay';
  kyc: KycStatus;
  risk?: Risk;
  updatedBy: string;
  updatedOn: string;
  requestedBy: string;
  requestedOn: string;
  /** corporate shareholder this party belongs to; undefined = the entity itself */
  parent?: string;
  uen?: string;
}

const SG = { flag: '🇸🇬', name: 'Singapore' };
const HK = { flag: '🇭🇰', name: 'Hong Kong' };
const V = { updatedBy: 'Vicky', updatedOn: '28/04/2026', requestedBy: 'Vicky', requestedOn: '28/04/2026' };
const none = { updatedBy: '-', updatedOn: '-', requestedBy: '-', requestedOn: '-' };

export const PARTIES: Party[] = [
  { id: 'elvira', name: 'Elvira Rohan', type: 'Individual', country: SG, position: 'Director', emailNote: 'pend', kyc: 'notStarted', ...none },
  { id: 'ira', name: 'Ira Grant', type: 'Individual', country: SG, position: 'Director', email: 'IraGrant@hiddengem.com', kyc: 'pend', ...V },
  { id: 'zachary', name: 'Zachary Lubowitz', type: 'Individual', country: SG, position: 'Director', email: 'ZacharyLubowitz@hiddengem.com', kyc: 'done', risk: 'low', ...V },
  { id: 'nick', name: 'Nick Williamson', type: 'Individual', country: HK, position: 'Director', email: 'NickWilliamson@hiddengem.com', kyc: 'progress', ...V },
  { id: 'mack', name: 'Mack Zboncak', type: 'Individual', country: HK, position: 'Shareholder', email: 'MackZboncak@hiddengem.com', kyc: 'notStarted', ...V },
  { id: 'moses', name: 'Moses Macejkovic', type: 'Individual', country: HK, position: 'Shareholder', emailNote: 'delay', kyc: 'notStarted', ...V },
  { id: 'conroy', name: 'Conroy LLC', type: 'Corporate', country: SG, position: 'Shareholder', uen: '201912345K', kyc: 'done', risk: 'medium', ...V },
  { id: 'gmk', name: 'Gorczany, Mertz and Kessler', type: 'Corporate', country: SG, position: 'Shareholder', uen: '199804567M', kyc: 'notStarted', ...V },
  // related parties of Conroy LLC
  { id: 'jon', name: 'Jon Homenick', type: 'Individual', country: SG, position: 'UBO', emailNote: 'pend', kyc: 'notStarted', parent: 'conroy', ...none },
  { id: 'regina', name: 'Regina Cassin', type: 'Individual', country: SG, position: 'Representative', email: 'ReginaCassin@conroy.com', kyc: 'pend', parent: 'conroy', ...V },
  { id: 'may', name: 'May Champlin', type: 'Individual', country: SG, position: 'UBO', email: 'MayChamplin@conroy.com', kyc: 'done', risk: 'low', parent: 'conroy', ...V },
];

export const ENTITY_ID = 'entity';
export const partyOf = (id: string) => PARTIES.find((p) => p.id === id);
export const childrenOf = (id: string) => PARTIES.filter((p) => (id === ENTITY_ID ? !p.parent : p.parent === id));

/** Has the party been screened (AML) yet? */
export const screened = (p?: Party) => !p || p.kyc === 'done' || p.kyc === 'progress';

const D = (id: string, s: Status, extra: Partial<Row> = {}): Row => {
  const sub = s === 'rev' || s === 'rej' || s === 'ok';
  return {
    id, s, v: [],
    by: sub ? 'Client' : '-', on: sub ? '24/04/2026' : '-',
    dl: s === 'none' ? '-' : '28/04/2026', ro: s === 'none' ? '-' : '14/04/2026', rb: s === 'none' ? '-' : 'Vicky',
    rvb: s === 'rej' || s === 'ok' ? 'Vicky' : '-', rvo: s === 'rej' || s === 'ok' ? '25/04/2026' : '-',
    ...extra,
  };
};

/** Document requirements of each related party (the entity's own are rows0 in model.ts). */
export const partyRows0 = (): Record<string, Row[]> => ({
  elvira: [D('pid', 'none'), D('pora', 'none'), D('cv', 'none')],
  ira: [D('pid', 'pend'), D('pora', 'pend'), D('cv', 'rev')],
  zachary: [D('pid', 'ok'), D('pora', 'ok'), D('cv', 'ok'), D('sow', 'ok')],
  nick: [D('pid', 'rev'), D('pora', 'rej', { why: 'The utility bill is older than 3 months. Please upload one issued in the last 3 months.' }), D('cv', 'delay'), D('sow', 'pend')],
  mack: [D('pid', 'none'), D('pora', 'none')],
  moses: [D('pid', 'delay'), D('pora', 'delay')],
  conroy: [D('acra', 'ok'), D('coi', 'ok'), D('rom', 'rev'), D('ubo', 'ok')],
  gmk: [D('acra', 'none'), D('coi', 'none')],
  jon: [D('pid', 'pend'), D('pora', 'pend')],
  regina: [D('pid', 'rev'), D('pora', 'pend'), D('pep', 'pend')],
  may: [D('pid', 'ok'), D('pora', 'ok'), D('sow', 'ok')],
});
