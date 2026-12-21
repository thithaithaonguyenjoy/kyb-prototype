import { Breadcrumb, Button, Card, Descriptions, Flex, Tabs, Tag, Tooltip, Typography, theme } from 'antd';
import { CheckCircleOutlined, LinkOutlined } from '@ant-design/icons';
import { useKyb } from '../state';
import { OverviewCards } from '../components/OverviewCards';
import { CasesTable, KycTag } from './CasesTable';
import { DocumentTable } from './DocumentTable';
import { ENTITY_ID, partyOf, type Party } from '../data/parties';

type TableProps = Parameters<typeof DocumentTable>[0];

/** eKYC of an individual: when it ran and what came back; Resend sends the link again. */
function EkycCard({ p }: { p: Party }) {
  const { token } = theme.useToken();
  const k = useKyb();
  const ran = p.kyc === 'done' || p.kyc === 'progress';
  const at = 'Jun 23, 2026, 2:01:27 PM';
  const pass = (t: string) => <Tag variant="outlined" color="success" icon={<CheckCircleOutlined />}>{t}</Tag>;
  const resend = (
    <Tooltip title={p.email ? undefined : `Add an email address for ${p.name} to send the eKYC link`}>
      <Button color="primary" variant="filled" icon={<LinkOutlined />} disabled={!p.email}
        onClick={() => k.toast('eKYC link resent', `The eKYC link was emailed to ${p.email}.`)}>
        {ran || p.kyc === 'pend' ? 'Resend' : 'Send eKYC link'}
      </Button>
    </Tooltip>
  );
  return (
    <Card variant="borderless" styles={{ body: { padding: 16 } }}>
      <Flex justify="space-between" align="center" style={{ marginBottom: 16 }}>
        <Typography.Title level={5} style={{ margin: 0 }}>eKYC</Typography.Title>
        {resend}
      </Flex>
      {ran ? (
        <Descriptions
          className="ekyc"
          column={{ xs: 1, md: 2 }}
          colon={false}
          size="small"
          items={[
            { key: 'c', label: 'Created at', children: at },
            { key: 'l', label: 'Liveness check result & liveness video', children: p.kyc === 'done' ? <Flex gap={8} align="center">{pass('Passed')}<Typography.Link>Watch video</Typography.Link></Flex> : '-' },
            { key: 'd', label: 'Device & IP address', children: 'iPhone 15 · Safari · 116.88.42.10' },
            { key: 'f', label: 'Face match result', children: p.kyc === 'done' ? pass('98% match') : '-' },
            { key: 't', label: 'KYC time', children: p.kyc === 'done' ? 'Jun 23, 2026, 2:09:03 PM' : '-' },
            { key: 's', label: 'KYC status', children: <KycTag s={p.kyc} /> },
            { key: 'i', label: 'ID verification result', children: p.kyc === 'done' ? pass('ID authentic') : <Typography.Text type="secondary">Waiting for the ID photo</Typography.Text> },
          ]}
        />
      ) : (
        <Typography.Text type="secondary" style={{ color: token.colorTextDescription }}>
          {p.email
            ? `The eKYC link was sent to ${p.email}. Results appear here once ${p.name} completes it.`
            : `No eKYC yet. ${p.name} has no email address, so the eKYC link can’t be sent.`}
        </Typography.Text>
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
      <Breadcrumb items={crumbs} />
      <OverviewCards party={p} risk={p.risk} />
      {p.type === 'Individual' ? (
        <>
          <EkycCard p={p} />
          <DocumentTable {...table} />
        </>
      ) : (
        <>
          <Tabs
            activeKey={k.view.tab}
            onChange={(t) => k.go({ tab: t as 'cases' | 'docs' })}
            tabBarStyle={{ margin: 0 }}
            items={[{ key: 'cases', label: 'Cases' }, { key: 'docs', label: 'Document' }]}
          />
          {k.view.tab === 'cases' ? <CasesTable owner={p.id} onRequest={onRequest} /> : <DocumentTable {...table} />}
        </>
      )}
    </Flex>
  );
}
