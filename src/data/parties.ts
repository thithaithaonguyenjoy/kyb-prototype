/**
 * Related parties of the entity (Cases tab), their case state and their own documents.
 * People and companies follow Figma frames "02 · Cases (KYB)", "03 · KYC — Individual"
 * and "04 · KYC — Corporate shareholder". Statuses are not stored here: they are derived
 * in logic.ts from the documents and the case state below.
 */
import type { Row, Status } from './model';
import type { CaseState } from './logic';
import { rel } from './dates';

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
  email?: string;
  /** no email yet: the email has been asked for (Sublib "[Status] Email collect") */
  emailCollect?: 'pend' | 'delay';
  /** corporate shareholder this party belongs to; undefined = the entity itself */
  parent?: string;
  uen?: string;
  /** what the AML provider will return for this party */
  riskIfScreened: Risk;
}

const SG = { flag: '🇸🇬', name: 'Singapore' };
const HK = { flag: '🇭🇰', name: 'Hong Kong' };

export const PARTIES: Party[] = [
  { id: 'elvira', name: 'Elvira Rohan', type: 'Individual', country: SG, position: 'Director', emailCollect: 'pend', riskIfScreened: 'low' },
  { id: 'ira', name: 'Ira Grant', type: 'Individual', country: SG, position: 'Director', email: 'IraGrant@hiddengem.com', riskIfScreened: 'low' },
  { id: 'zachary', name: 'Zachary Lubowitz', type: 'Individual', country: SG, position: 'Director', email: 'ZacharyLubowitz@hiddengem.com', riskIfScreened: 'low' },
  { id: 'nick', name: 'Nick Williamson', type: 'Individual', country: HK, position: 'Director', email: 'NickWilliamson@hiddengem.com', riskIfScreened: 'medium' },
  { id: 'mack', name: 'Mack Zboncak', type: 'Individual', country: HK, position: 'Shareholder', email: 'MackZboncak@hiddengem.com', riskIfScreened: 'low' },
  { id: 'moses', name: 'Moses Macejkovic', type: 'Individual', country: HK, position: 'Shareholder', emailCollect: 'delay', riskIfScreened: 'high' },
  { id: 'conroy', name: 'Conroy LLC', type: 'Corporate', country: SG, position: 'Shareholder', uen: '201912345K', riskIfScreened: 'medium' },
  { id: 'gmk', name: 'Gorczany, Mertz and Kessler', type: 'Corporate', country: SG, position: 'Shareholder', uen: '199804567M', riskIfScreened: 'low' },
  // related parties of Conroy LLC
  { id: 'jon', name: 'Jon Homenick', type: 'Individual', country: SG, position: 'UBO', emailCollect: 'pend', parent: 'conroy', riskIfScreened: 'low' },
  { id: 'regina', name: 'Regina Cassin', type: 'Individual', country: SG, position: 'Representative', email: 'ReginaCassin@conroy.com', parent: 'conroy', riskIfScreened: 'low' },
  { id: 'may', name: 'May Champlin', type: 'Individual', country: SG, position: 'UBO', email: 'MayChamplin@conroy.com', parent: 'conroy', riskIfScreened: 'low' },
];

export const ENTITY_ID = 'entity';
export const partyOf = (id: string) => PARTIES.find((p) => p.id === id);
export const childrenOf = (id: string) => PARTIES.filter((p) => (id === ENTITY_ID ? !p.parent : p.parent === id));

// ------------------------------------------------------------------ case state at the start
const V = () => ({ updatedBy: 'Vicky', updatedOn: rel(-6), requestedBy: 'Vicky', requestedOn: rel(-14) });
const none = { updatedBy: '-', updatedOn: '-', requestedBy: '-', requestedOn: '-' };
const C = (ekyc: CaseState['ekyc'], aml: CaseState['aml'], risk?: Risk, meta = V()): CaseState => ({ ekyc, aml, risk, ...meta });

export const cases0 = (): Record<string, CaseState> => ({
  [ENTITY_ID]: C('notStarted', 'done', 'low'),
  elvira: C('notStarted', 'none', undefined, { ...none, requestedBy: 'Vicky', requestedOn: rel(-14) }),
  ira: C('pend', 'none'),
  zachary: C('done', 'done', 'low'),
  nick: C('progress', 'none'),
  mack: C('notStarted', 'none'),
  moses: C('notStarted', 'none'),
  conroy: C('notStarted', 'done', 'medium'),
  gmk: C('notStarted', 'none'),
  jon: C('notStarted', 'none', undefined, { ...none, requestedBy: 'Vicky', requestedOn: rel(-14) }),
  regina: C('pend', 'none'),
  may: C('done', 'done', 'low'),
});

// ------------------------------------------------------------------ documents at the start
/** One requirement. Pending ones are due in a week, delayed ones were due 3 days ago. */
const D = (id: string, s: Status, extra: Partial<Row> = {}): Row => {
  const sub = s === 'rev' || s === 'rej' || s === 'ok';
  const reviewed = s === 'rej' || s === 'ok';
  return {
    id, s, v: [],
    by: sub ? 'Client' : '-', on: sub ? rel(-5) : '-',
    dl: s === 'none' ? '-' : s === 'delay' ? rel(-3) : rel(7),
    ro: s === 'none' ? '-' : rel(-14), rb: s === 'none' ? '-' : 'Vicky',
    rvb: reviewed ? 'Vicky' : '-', rvo: reviewed ? rel(-4) : '-',
    ...extra,
  };
};

/** Document requirements of each related party (the entity's own are rows0 in model.ts). */
export const partyRows0 = (): Record<string, Row[]> => ({
  elvira: [D('pid', 'pend'), D('pora', 'pend'), D('cv', 'pend')],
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
