import { useMemo, useState } from 'react';
import { Button, Card, Flex, Table, Tag, Tooltip, Typography, theme, type TableColumnsType } from 'antd';
import { BankOutlined, LinkOutlined, SendOutlined, UserOutlined } from '@ant-design/icons';
import { useKyb } from '../state';
import { CalmSelect } from '../components/CalmSelect';
import { KYC_LABEL, RISK_LABEL, childrenOf, type KycStatus, type Party, type Risk } from '../data/parties';
import { DOC_LABEL } from '../data/logic';
import type { Status } from '../data/model';

const KYC_COLOR: Record<KycStatus, string | undefined> = {
  notStarted: undefined, pend: 'purple', delay: 'gold', progress: 'processing', done: 'success',
};
const RISK_COLOR: Record<Risk, string> = { low: 'success', medium: 'warning', high: 'error' };

export const KycTag = ({ s }: { s: KycStatus }) => <Tag variant="outlined" color={KYC_COLOR[s]}>{KYC_LABEL[s]}</Tag>;
export const RiskTag = ({ r }: { r?: Risk }) => (r ? <Tag variant="outlined" color={RISK_COLOR[r]}>{RISK_LABEL[r]}</Tag> : <>-</>);
const DOC_COLOR: Record<Status, string | undefined> = { none: undefined, pend: 'purple', delay: 'gold', rev: 'processing', rej: 'error', ok: 'success' };
export const DocTag = ({ s }: { s: Status }) => <Tag variant="outlined" color={DOC_COLOR[s]}>{DOC_LABEL[s]}</Tag>;

type F = { type: string[]; country: string[]; kyc: string[]; risk: string[] };
const noF = (): F => ({ type: [], country: [], kyc: [], risk: [] });

/** One row: the party plus everything derived from its documents and case state. */
type CaseRow = Party & { kyc: KycStatus; docs: Status; risk?: Risk; updatedBy: string; updatedOn: string; requestedBy: string; requestedOn: string };

/** Related KYC Cases (Figma "[Section][KYC] Related KYC Cases"). `owner` = entity or a corporate shareholder. */
export function CasesTable({ owner, onRequest }: { owner: string; onRequest: () => void }) {
  const k = useKyb();
  const { token } = theme.useToken();
  const all: CaseRow[] = useMemo(() => childrenOf(owner).map((p) => ({
    ...p, ...k.cases[p.id], kyc: k.kycOf(p), docs: k.docStatusOf(p.id), risk: k.riskFor(p.id),
  })), [owner, k]);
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
      title: 'Related Party', key: 'name', fixed: 'left', width: 270,
      render: (_, p) => (
        <Flex align="center" gap={16}>
          {p.type === 'Corporate'
            ? <BankOutlined style={{ color: token.colorPrimary }} aria-label="Corporate" />
            : <UserOutlined style={{ color: token.colorPrimary }} aria-label="Individual" />}
          <Button type="link" className="cell-link" onClick={() => k.go({ party: p.id, tab: 'cases' })}>{p.name}</Button>
        </Flex>
      ),
    },
    { title: <>Nationality/<br />Country of Origin</>, key: 'country', width: 160, render: (_, p) => <span>{p.country.flag} {p.country.name}</span> },
    { title: 'Position', key: 'pos', width: 140, render: (_, p) => p.position },
    {
      title: 'Email', key: 'email', width: 200, ellipsis: { showTitle: false },
      render: (_, p) => (p.email ? <Tooltip title={p.email} placement="topLeft"><span>{p.email}</span></Tooltip> : '-'),
    },
    // status of the party's requested documents (most urgent first), see logic.ts docStatus
    { title: 'Document Status', key: 'docs', width: 170, render: (_, p) => <DocTag s={p.docs} /> },
    { title: 'KYC Status', key: 'kyc', width: 160, render: (_, p) => <KycTag s={p.kyc} /> },
    { title: 'Risk Level', key: 'risk', width: 140, render: (_, p) => <RiskTag r={p.risk} /> },
    { title: <>Last Updated<br />By</>, key: 'ub', width: 140, render: (_, p) => dash(p.updatedBy) },
    { title: <>Last Updated<br />On</>, key: 'uo', width: 140, render: (_, p) => dash(p.updatedOn) },
    { title: 'Requested By', key: 'rb', width: 140, render: (_, p) => dash(p.requestedBy) },
    { title: 'Requested On', key: 'ro', width: 140, render: (_, p) => dash(p.requestedOn) },
  ];

  const opts = (xs: string[]) => [...new Set(xs)].map((o) => ({ value: o, label: o }));
  const filter = (label: string, key: keyof F, options: { value: string; label: string }[]) => (
    <Flex vertical gap={8} style={{ width: 224 }}>
      <span id={`cf-${key}`}>{label}</span>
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
    </Flex>
  );

  const clear = () => setF(noF());
  // eKYC (ID check, liveness, face match) is for individuals with an email address
  const requestEkyc = () => {
    const picked = all.filter((p) => k.casePicked.includes(p.id));
    const ok = k.requestEkyc(picked.map((p) => p.id));
    if (!picked.length) return k.toast('Select who should do eKYC', 'Tick the related parties in the table first, then send them the eKYC link.', 'error');
    if (!ok.length) return k.toast('No eKYC link sent', 'eKYC is for individuals with an email address who haven’t done it yet. None of the selected parties qualify.', 'error');
    const skipped = picked.length - ok.length;
    k.toast('eKYC link sent', `The eKYC link was emailed to ${ok.length === 1 ? ok[0].name : `${ok.length} individuals`}.${skipped ? ` ${skipped} selected part${skipped > 1 ? 'ies were' : 'y was'} skipped: no email, not an individual, or eKYC already started.` : ''}`);
    k.setCasePicked([]);
  };
  return (
    <Card className="table-card" styles={{ body: { padding: 0 } }}>
      <Flex wrap align="center" gap={12} style={{ padding: 16 }}>
        <Typography.Title level={5} style={{ margin: 0, flex: 1, display: 'flex', alignItems: 'center', gap: 8 }}>
          Related KYC Cases <Tag style={{ marginInlineEnd: 0, fontWeight: 400 }}>{filtering ? `${visible.length} of ${all.length}` : all.length}</Tag>
        </Typography.Title>
        <Flex wrap gap={8} align="center">
          {k.casePicked.length > 0 && <span aria-live="polite" style={{ marginInlineEnd: 8 }}><b>{k.casePicked.length}</b> selected</span>}
          <Button color="primary" variant="filled" icon={<LinkOutlined />} onClick={requestEkyc}>Request eKYC</Button>
          <Button color="primary" variant="filled" icon={<SendOutlined />} onClick={onRequest}>Request Information</Button>
        </Flex>
      </Flex>
      <Flex wrap align="flex-end" gap="12px 16px" style={{ padding: '0 16px 16px' }} role="group" aria-label="Filter related parties">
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
        scroll={{ x: 1810 }}
        rowSelection={{
          fixed: true,
          columnWidth: 48,
          selectedRowKeys: k.casePicked,
          onChange: (keys) => k.setCasePicked(keys.map(String)),
          getCheckboxProps: (p) => ({ 'aria-label': `Select ${p.name}` }),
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
