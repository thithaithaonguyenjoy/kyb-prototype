import { Avatar, Button, Card, Divider, Flex, Tag, Typography, theme } from 'antd';
import { ArrowRightOutlined, CheckCircleOutlined, CheckSquareOutlined, ClockCircleOutlined, UserOutlined } from '@ant-design/icons';
import { RISK_SCORE, screened, type Party, type Risk } from '../data/parties';

const RISK_WORD: Record<Risk, string> = { low: 'Low', medium: 'Medium', high: 'High' };

/** Overall risk rating: label, rating word, score and a green → red scale with a marker. */
function RiskRating({ risk }: { risk?: Risk }) {
  const { token } = theme.useToken();
  const color = risk === 'high' ? token.colorError : risk === 'medium' ? token.colorWarning : token.colorSuccess;
  const score = risk ? RISK_SCORE[risk] : undefined;
  return (
    <div className="risk" style={{ flex: 1, minWidth: 220 }}>
      <Flex justify="space-between" className="risk-labels">
        <span>Overall risk rating</span><span>Risk score</span>
      </Flex>
      <Flex justify="space-between" align="flex-end">
        <span className="risk-word" style={{ color: risk ? color : token.colorTextDescription }}>{risk ? RISK_WORD[risk] : 'Not rated yet'}</span>
        <span className="risk-score" style={{ color: risk ? color : token.colorTextDescription }}>{score ?? '-'}</span>
      </Flex>
      <div className={`risk-bar${risk ? '' : ' is-empty'}`} role="img" aria-label={risk ? `Risk score ${score} of 100` : 'No risk score yet'}>
        <span className="risk-marker" style={{ left: `${score ?? 0}%` }} />
      </div>
    </div>
  );
}

const CHECKLIST = ['Review Document', 'KYC', 'AML Screening', 'Risk Assessment'];

/**
 * The two cards at the top of a KYC page (Figma "Overall"): risk + completion checklist,
 * and sanction screening. `party` undefined = the entity itself.
 */
export function OverviewCards({ party, risk, screenNote }: { party?: Party; risk?: Risk; screenNote?: string }) {
  const { token } = theme.useToken();
  const individual = party?.type === 'Individual';
  const ran = screened(party);
  const kind = individual ? 'individual' : 'entity';
  const items = [
    ...(individual ? [{ t: 'PEP screening', ok: true }] : []),
    { t: 'Sanctions screening', ok: true },
    { t: 'Adverse Media', ok: false },
  ];
  return (
    <div className="cards">
      <Card variant="borderless" styles={{ body: { padding: 16 } }}>
        <Flex gap={24} wrap align="flex-start">
          {individual && party && (
            <Flex gap={12} align="center" style={{ flex: 1, minWidth: 220 }}>
              <Avatar size={60} icon={<UserOutlined />} style={{ background: token.colorTextQuaternary, flex: 'none' }} />
              <div className="profile">
                <b>{party.name}</b>
                <span>{party.position}</span>
                <span>{party.email ?? 'No email yet'}</span>
              </div>
            </Flex>
          )}
          <RiskRating risk={risk} />
        </Flex>
        <Divider style={{ margin: '24px 0 20px' }} />
        <Typography.Title level={5} style={{ margin: '0 0 12px' }}>Completion checklist</Typography.Title>
        <Flex wrap gap="8px 24px" style={{ color: token.colorPrimary }}>
          {CHECKLIST.map((t) => <span key={t}><CheckSquareOutlined /> {t}</span>)}
        </Flex>
      </Card>
      <Card variant="borderless" styles={{ body: { padding: 16 } }}>
        <Typography.Title level={5} style={{ margin: '0 0 12px' }}>Sanction screening</Typography.Title>
        <Typography.Paragraph type="secondary" style={{ marginBottom: ran ? 16 : 0 }}>
          {ran ? (party ? `AML screening has been run for this ${kind}` : screenNote) : `No screening has been run for this ${kind} yet`}
        </Typography.Paragraph>
        {ran && (
          <Flex vertical gap={8}>
            {items.map((i) => (
              <Flex key={i.t} align="center" gap={12} className="screen-row">
                <span className="screen-dot" style={{ background: i.ok ? token.colorSuccess : token.colorWarning }} />
                <Flex vertical style={{ flex: 1 }}>
                  <b>{i.t}</b>
                  <Typography.Text type="secondary" style={{ fontSize: 12, lineHeight: '20px' }}>ID authentic, liveness passed</Typography.Text>
                </Flex>
                {i.ok
                  ? <Tag variant="outlined" color="success" icon={<CheckCircleOutlined />}>No match</Tag>
                  : <Tag variant="outlined" color="warning" icon={<ClockCircleOutlined />}>2 hits</Tag>}
                <Button type="text" aria-label={`Open ${i.t}`} icon={<ArrowRightOutlined style={{ color: token.colorPrimary }} />} />
              </Flex>
            ))}
          </Flex>
        )}
      </Card>
    </div>
  );
}
