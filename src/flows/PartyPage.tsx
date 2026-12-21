import { Breadcrumb, Button, Card, Flex, Tabs, Tag, Tooltip, Typography, theme } from 'antd';
import { ChevronRight, CircleCheck, Link } from 'lucide-react';
import { useKyb } from '../state';
import { OverviewCards } from '../components/OverviewCards';
import { CasesTable, KycTag } from './CasesTable';
import { DocumentTable } from './DocumentTable';
import { ENTITY_ID, partyOf, type Party } from '../data/parties';

type TableProps = Parameters<typeof DocumentTable>[0];

/**
 * eKYC of an individual: Not Started → Submission Pending (link sent) → In Progress
 * (link opened) → Completed (Didit returned the result). Send / Resend sends the link.
 */
function EkycCard({ p }: { p: Party }) {
  const { token } = theme.useToken();
  const k = useKyb();
  const e = k.cases[p.id].ekyc;
  const done = e === 'done';
  const at = 'Jun 23, 2026, 2:01:27 PM';
  const pass = (t: string) => <Tag variant="outlined" color="success" icon={<CircleCheck size={12} />}>{t}</Tag>;
  const send = () => {
    if (e === 'progress') return k.toast('eKYC link resent', `The eKYC link was emailed to ${p.email} again. ${p.name} has already started.`);
    k.requestEkyc([p.id]);
    k.toast(e === 'pend' ? 'eKYC link resent' : 'eKYC link sent', `The eKYC link was emailed to ${p.email}.`);
  };
  const button = !done && (
    <Tooltip title={p.email ? undefined : `Add an email address for ${p.name} to send the eKYC link`}>
      <Button color="primary" variant="filled" icon={<Link size={16} />} disabled={!p.email} onClick={send}>
        {e === 'notStarted' ? 'Send eKYC link' : 'Resend'}
      </Button>
    </Tooltip>
  );
  const text = {
    notStarted: p.email ? `No eKYC yet. Send the link to ${p.email} to start.` : `No eKYC yet. ${p.name} has no email address, so the eKYC link can’t be sent.`,
    pend: `The eKYC link was sent to ${p.email}. Waiting for ${p.name} to open it.`,
    progress: `${p.name} opened the link and is doing eKYC. Results appear here once Didit returns them.`,
  };
  return (
    <Card variant="borderless" styles={{ body: { padding: 16 } }}>
      <Flex justify="space-between" align="center" style={{ marginBottom: 16 }} gap={12}>
        <Flex align="center" gap={12}>
          <span className="card-title">eKYC</span>
          <KycTag s={e} />
        </Flex>
        {button}
      </Flex>
      {done ? (
        // Figma "Didit Result": two columns, each a list of "label value" lines 12px apart
        <div className="ekyc">
          {[
            [['Created at', at], ['Device & IP address', 'iPhone 15 · Safari · 116.88.42.10'], ['KYC time', 'Jun 23, 2026, 2:09:03 PM'], ['KYC status', <KycTag key="s" s={e} />], ['ID verification result', pass('ID authentic')]],
            [['Liveness check result & liveness video', <Flex key="l" gap={8} align="center">{pass('Passed')}<Typography.Link>Watch video</Typography.Link></Flex>], ['Face match result', pass('98% match')], ['Provider', 'Didit']],
          ].map((col, i) => (
            <dl key={i}>
              {col.map(([label, value]) => (
                <div key={String(label)}><dt>{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
          ))}
        </div>
      ) : (
        <Typography.Text style={{ color: token.colorTextDescription }}>{text[e]}</Typography.Text>
      )}
    </Card>
  );
}

/**
 * KYC page of one related party (Figma "03 · KYC — Individual", "04 · KYC — Corporate shareholder").
 * Individuals: overview, eKYC, their document requirements. Corporate shareholders: overview,
 * then Cases (their own related parties) and Document tabs.
 */
export function PartyPage({ table, onRequest }: { table: TableProps; onRequest: () => void }) {
  const k = useKyb();
  const p = k.partyInfo!;
  const parent = p.parent ? partyOf(p.parent) : undefined;
  const crumbs = [
    { title: <a onClick={() => k.go({ party: ENTITY_ID, tab: 'cases' })}>Overall</a> },
    ...(parent ? [{ title: <a onClick={() => k.go({ party: parent.id, tab: 'cases' })}>{parent.name}</a> }] : []),
    { title: p.name },
  ];
  return (
    <Flex vertical gap={20}>
      <Breadcrumb items={crumbs} separator={<ChevronRight size={12} style={{ verticalAlign: -1 }} />} />
      <OverviewCards id={p.id} />
      {p.type === 'Individual' ? (
        <>
          <EkycCard p={p} />
          <DocumentTable {...table} />
        </>
      ) : (
        <>
          <Tabs
            className="kyc-tabs"
            activeKey={k.view.tab}
            onChange={(t) => k.go({ tab: t as 'cases' | 'docs' })}
            items={[{ key: 'cases', label: 'Cases' }, { key: 'docs', label: 'Document' }]}
          />
          {k.view.tab === 'cases' ? <CasesTable owner={p.id} onRequest={onRequest} /> : <DocumentTable {...table} />}
        </>
      )}
    </Flex>
  );
}
