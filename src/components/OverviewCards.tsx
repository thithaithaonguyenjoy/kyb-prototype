import { Avatar, Button, Card, Divider, Flex, Spin, Tag, Typography, theme } from 'antd';
import { ArrowRightOutlined, BorderOutlined, CheckCircleOutlined, CheckSquareOutlined, ClockCircleOutlined, SafetyOutlined, UserOutlined } from '@ant-design/icons';
import { useKyb } from '../state';
import { ENTITY_ID, RISK_SCORE, partyOf, type Risk } from '../data/parties';

const RISK_WORD: Record<Risk, string> = { low: 'Low', medium: 'Medium', high: 'High' };

/** Overall risk rating: label, rating word, score and a green → red scale with a marker. */
function RiskRating({ risk }: { risk?: Risk }) {
  const { token } = theme.useToken();
  const color = risk === 'high' ? token.colorError : risk === 'medium' ? token.colorWarning : token.colorSuccess;
  const score = risk ? RISK_SCORE[risk] : undefined;
  if (!risk) {
    // the risk bar appears only once the AML provider has returned a score
    return (
      <div className="risk" style={{ flex: 1, minWidth: 220 }}>
        <div className="risk-labels">Overall risk rating</div>
        <Typography.Text type="secondary">The risk score appears after AML screening.</Typography.Text>
      </div>
    );
  }
  return (
    <div className="risk" style={{ flex: 1, minWidth: 220 }}>
      <Flex justify="space-between" className="risk-labels">
        <span>Overall risk rating</span><span>Risk score</span>
      </Flex>
      <Flex justify="space-between" align="flex-end">
        <span className="risk-word" style={{ color }}>{RISK_WORD[risk]}</span>
        <span className="risk-score" style={{ color }}>{score}</span>
      </Flex>
      <div className="risk-bar" role="img" aria-label={`Risk score ${score} of 100`}>
        <span className="risk-marker" style={{ left: `${score}%` }} />
      </div>
    </div>
  );
}


/**
 * The two cards at the top of a KYC page (Figma "Overall"): risk + completion checklist,
 * and sanction screening. The risk bar appears and Risk Assessment is ticked only once the
 * AML provider has returned the score; each checklist step is ticked when it is done.
 */
export function OverviewCards({ id = ENTITY_ID }: { id?: string }) {
  const { token } = theme.useToken();
  const k = useKyb();
  const party = partyOf(id);
  const individual = party?.type === 'Individual';
  const aml = k.cases[id].aml;
  const risk = k.riskFor(id);
  const done = k.checklistOf(id);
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
        <Flex wrap gap="8px 24px" role="list" aria-label="Completion checklist">
          {Object.entries(done).map(([t, ok]) => (
            <span key={t} role="listitem" className={`check-item${ok ? ' is-done' : ''}`} style={{ color: ok ? token.colorPrimary : token.colorTextDescription }}>
              {ok ? <CheckSquareOutlined /> : <BorderOutlined />} {t}<span className="sr-only">{ok ? ' (done)' : ' (not done)'}</span>
            </span>
          ))}
        </Flex>
      </Card>
      <Card variant="borderless" styles={{ body: { padding: 16 } }}>
        <Flex justify="space-between" align="center" gap={12} style={{ marginBottom: 12 }}>
          <Typography.Title level={5} style={{ margin: 0 }}>Sanction screening</Typography.Title>
          {/* AML also starts with every Request Information; the account manager can run it any time */}
          <Button color="primary" variant="filled" icon={<SafetyOutlined />} loading={aml === 'running'}
            onClick={() => { k.runAml([id]); k.touch([id]); }}>
            {aml === 'running' ? 'Screening…' : aml === 'done' ? 'Rerun AML Screening' : 'Run AML Screening'}
          </Button>
        </Flex>
        <Typography.Paragraph type="secondary" style={{ marginBottom: aml === 'done' ? 16 : 0 }}>
          {aml === 'done' && `AML screening has been run for this ${kind}`}
          {aml === 'running' && <Flex gap={8} align="center"><Spin size="small" />AML screening is running. Results and the risk score will appear here.</Flex>}
          {aml === 'none' && `No screening has been run for this ${kind} yet`}
        </Typography.Paragraph>
        {aml === 'done' && (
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
