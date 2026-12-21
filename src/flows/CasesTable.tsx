import { useMemo, useState } from 'react';
import { Button, Card, Flex, Table, Tag, Tooltip, theme, type TableColumnsType } from 'antd';
import { Building, Link, Send, User } from 'lucide-react';
import { useKyb } from '../state';
import { CalmSelect } from '../components/CalmSelect';
import { ExpandButton, FilterItem, SectionHeader } from '../components/Section';
import { KYC_LABEL, RISK_LABEL, childrenOf, type KycStatus, type Party, type Risk } from '../data/parties';

// Sublib "[Status] KYC status", "[Status] Risk Assessment" and "[Status] Email collect"
const KYC_COLOR: Record<KycStatus, string | undefined> = {
  notStarted: undefined, pend: 'purple', delay: 'warning', progress: 'processing', done: 'success',
};
const RISK_COLOR: Record<Risk, string> = { low: 'success', medium: 'warning', high: 'error' };

export const KycTag = ({ s }: { s: KycStatus }) => <Tag variant="outlined" color={KYC_COLOR[s]}>{KYC_LABEL[s]}</Tag>;
export const RiskTag = ({ r }: { r?: Risk }) => (r ? <Tag variant="outlined" color={RISK_COLOR[r]}>{RISK_LABEL[r]}</Tag> : <>-</>);
const EmailCollectTag = ({ s }: { s: 'pend' | 'delay' }) => (
  <Tag variant="outlined" color={s === 'pend' ? 'purple' : 'warning'}>{s === 'pend' ? 'Submission Pending' : 'Submission Delayed'}</Tag>
);

type F = { type: string[]; country: string[]; kyc: string[]; risk: string[] };
const noF = (): F => ({ type: [], country: [], kyc: [], risk: [] });

/** One row: the party plus everything derived from its documents and case state. */
type CaseRow = Party & {
  kyc: KycStatus; risk?: Risk; updatedBy: string; updatedOn: string; requestedBy: string; requestedOn: string;
  /** related parties of a corporate shareholder, shown when the row is expanded */
  children?: CaseRow[];
  nested?: boolean;
};

/**
 * Related KYC Cases (Figma "[Section][KYC] Related KYC Cases"). `owner` = entity or a corporate
 * shareholder. Fixed left: selection 48, party icon 48, name 176, expand 48 (corporate rows open
 * their own related parties in place).
 */
export function CasesTable({ owner, onRequest }: { owner: string; onRequest: () => void }) {
  const k = useKyb();
  const { token } = theme.useToken();
  const [expanded, setExpanded] = useState<string[]>([]);
  const toRow = (p: Party, nested = false): CaseRow => {
    const kids = childrenOf(p.id);
    return {
      ...p, ...k.cases[p.id], kyc: k.kycOf(p), risk: k.riskFor(p.id), nested,
      children: !nested && p.type === 'Corporate' && kids.length ? kids.map((c) => toRow(c, true)) : undefined,
    };
  };
  const all: CaseRow[] = useMemo(() => childrenOf(owner).map((p) => toRow(p)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [owner, k.cases, k.kycOf, k.riskFor]);
  const [f, setF] = useState<F>(noF);
  const filtering = Object.values(f).some((x) => x.length);

  const visible = all.filter((p) =>
    (!f.type.length || f.type.includes(p.type)) &&
    (!f.country.length || f.country.includes(p.country.name)) &&
    (!f.kyc.length || f.kyc.includes(KYC_LABEL[p.kyc])) &&
    (!f.risk.length || (p.risk && f.risk.includes(RISK_LABEL[p.risk]))));

  const dash = (v?: string) => v || '-';
  const columns: TableColumnsType<CaseRow> = [
    {
      title: '', key: 'icon', fixed: 'left', width: 48, className: 'cell-icon',
      render: (_, p) => (p.type === 'Corporate'
        ? <Building size={16} color={token.colorPrimary} aria-label="Corporate" />
        : <User size={16} color={token.colorPrimary} aria-label="Individual" />),
    },
    {
      title: 'Related Party', key: 'name', fixed: 'left', width: 176, ellipsis: { showTitle: false },
      render: (_, p) => (
        <Tooltip title={p.name.length > 20 ? p.name : undefined} placement="topLeft">
          <Button type="link" className={`cell-link${p.nested ? ' is-nested' : ''}`} onClick={() => k.go({ party: p.id, tab: 'cases' })}>{p.name}</Button>
        </Tooltip>
      ),
    },
    {
      title: '', key: 'expand', fixed: 'left', width: 48, className: 'cell-expand',
      render: (_, p) => {
        if (!p.children) return null;
        const open = expanded.includes(p.id);
        return <ExpandButton open={open} label={`${open ? 'Hide' : 'Show'} the related parties of ${p.name}`}
          onClick={() => setExpanded(open ? expanded.filter((x) => x !== p.id) : [...expanded, p.id])} />;
      },
    },
    { title: <>Nationality/<br />Country of Origin</>, key: 'country', width: 160, render: (_, p) => <span>{p.country.flag} {p.country.name}</span> },
    { title: 'Position', key: 'pos', width: 140, render: (_, p) => p.position },
    {
      // no email yet: the status of collecting it (Sublib "[Status] Email collect")
      title: 'Email', key: 'email', width: 200, ellipsis: { showTitle: false },
      render: (_, p) => (p.email
        ? <Tooltip title={p.email} placement="topLeft"><span>{p.email}</span></Tooltip>
        : p.emailCollect ? <EmailCollectTag s={p.emailCollect} /> : '-'),
    },
    { title: 'KYC Status', key: 'kyc', width: 160, render: (_, p) => <KycTag s={p.kyc} /> },
    { title: 'Risk Level', key: 'risk', width: 140, render: (_, p) => <RiskTag r={p.risk} /> },
    { title: <>Last Updated<br />By</>, key: 'ub', width: 140, ellipsis: true, render: (_, p) => dash(p.updatedBy) },
    { title: <>Last Updated<br />On</>, key: 'uo', width: 140, render: (_, p) => dash(p.updatedOn) },
    { title: 'Requested By', key: 'rb', width: 140, render: (_, p) => dash(p.requestedBy) },
    { title: 'Requested On', key: 'ro', width: 140, render: (_, p) => dash(p.requestedOn) },
  ];

  const opts = (xs: string[]) => [...new Set(xs)].map((o) => ({ value: o, label: o }));
  const filter = (label: string, key: keyof F, options: { value: string; label: string }[]) => (
    <FilterItem label={label} id={`cf-${key}`}>
      <CalmSelect<string[]>
        mode="multiple"
        aria-labelledby={`cf-${key}`}
        placeholder="Please Select"
        value={f[key]}
        onChange={(v) => setF({ ...f, [key]: v })}
        options={options}
        maxTagCount={1}
        maxTagPlaceholder={(o) => `+${o.length}`}
        showSearch={false}
        style={{ width: '100%' }}
      />
    </FilterItem>
  );

  const clear = () => setF(noF());
  // who can get an eKYC link: rule in logic.ts canRequestEkyc (individual, has an email, not started).
  // The button stays disabled until at least one of them is ticked.
  const picked = all.filter((p) => k.casePicked.includes(p.id));
  const eligible = picked.filter((p) => k.ekycAllowed(p));
  const noEmail = picked.filter((p) => p.type === 'Individual' && !p.email);
  const ekycHint = !picked.length
    ? 'Tick the individuals who should do eKYC'
    : !eligible.length
      ? (noEmail.length === picked.length ? 'eKYC needs an email address. The selected individuals don’t have one yet.' : 'None of the selected parties can get an eKYC link: it needs an individual with an email who hasn’t started eKYC.')
      : undefined;
  const requestEkyc = () => {
    const sent = k.requestEkyc(eligible.map((p) => p.id));
    const skipped = picked.length - sent.length;
    k.toast('eKYC link sent', `The eKYC link was emailed to ${sent.length === 1 ? sent[0].name : `${sent.length} individuals`}.${skipped ? ` ${skipped} selected part${skipped > 1 ? 'ies were' : 'y was'} skipped: no email, not an individual, or eKYC already started.` : ''}`);
    k.setCasePicked([]);
  };
  return (
    <Card className="table-card" styles={{ body: { padding: 0 } }}>
      <SectionHeader
        title="Related KYC Cases"
        count={filtering ? `${visible.length} of ${all.length}` : all.length}
        picked={k.casePicked.length}
        actions={<>
          <Tooltip title={ekycHint}>
            <Button color="primary" variant="filled" icon={<Link size={16} />} disabled={!eligible.length} onClick={requestEkyc}>
              {eligible.length && eligible.length < picked.length ? `Request eKYC (${eligible.length})` : 'Request eKYC'}
            </Button>
          </Tooltip>
          <Button color="primary" variant="filled" icon={<Send size={16} />} onClick={onRequest}>Request Information</Button>
        </>}
      />
      <Flex wrap align="flex-end" gap={16} className="section-filter" role="group" aria-label="Filter related parties">
        {filter('Party Type', 'type', opts(['Individual', 'Corporate']))}
        {filter('Nationality/Country of Origin', 'country', opts(all.map((p) => p.country.name)))}
        {filter('KYC Status', 'kyc', Object.values(KYC_LABEL).map((o) => ({ value: o, label: o })))}
        {filter('Risk Level', 'risk', Object.values(RISK_LABEL).map((o) => ({ value: o, label: o })))}
        {filtering && <Button type="link" onClick={clear}>Clear filters</Button>}
      </Flex>
      <Table<CaseRow>
        className="doc-table cases-table"
        rowKey="id"
        columns={columns}
        dataSource={visible}
        pagination={false}
        scroll={{ x: 1712 }}
        rowClassName={(p) => (p.nested ? 'ver-row' : '')}
        expandable={{ expandedRowKeys: expanded, expandIcon: () => null, indentSize: 0 }}
        rowSelection={{
          fixed: true,
          columnWidth: 48,
          selectedRowKeys: k.casePicked,
          onChange: (keys) => k.setCasePicked(keys.map(String).filter((id) => all.some((p) => p.id === id))),
          getCheckboxProps: (p) => ({ disabled: p.nested, 'aria-label': `Select ${p.name}` }),
          renderCell: (_c, p, _i, node) => (p.nested ? null : node),
        }}
        locale={{
          emptyText: all.length ? (
            <span style={{ color: token.colorTextDescription }}>
              No related parties match these filters.{' '}
              <Button type="link" style={{ padding: 0 }} onClick={clear}>Clear filters</Button>
            </span>
          ) : <span style={{ color: token.colorTextDescription }}>No Related Party</span>,
        }}
      />
    </Card>
  );
}
