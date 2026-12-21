import { Avatar, Button, Card, Divider, Flex, Slider, Spin, Tag, Typography, theme } from 'antd';
import { ArrowRight, CircleAlert, CircleCheck, ShieldCheck, Square, SquareCheckBig, User } from 'lucide-react';
import { useKyb } from '../state';
import { ENTITY_ID, RISK_SCORE, partyOf, type Risk } from '../data/parties';

const RISK_WORD: Record<Risk, string> = { low: 'Low', medium: 'Medium', high: 'High' };

/**
 * Figma "[Card] KYC risk rating": uppercase labels, rating word and score, and the risk
 * scale drawn with the Slider component (gradient rail, handle at the score, read-only).
 * It only appears once the AML provider has returned a score.
 */
function RiskRating({ risk }: { risk?: Risk }) {
  const { token } = theme.useToken();
  if (!risk) {
    return (
      <div className="risk">
        <div className="risk-label">Overall risk rating</div>
        <Typography.Text type="secondary">The risk score appears after AML screening.</Typography.Text>
      </div>
    );
  }
  const score = RISK_SCORE[risk];
  const text = { low: token.colorSuccessText, medium: token.colorWarningText, high: token.colorErrorText }[risk];
  const base = { low: token.colorSuccess, medium: token.colorWarning, high: token.colorError }[risk];
  return (
    <div className="risk">
      <Flex justify="space-between" align="flex-start">
        <div>
          <div className="risk-label">Overall risk rating</div>
          <div className="risk-word" style={{ color: text }}>{RISK_WORD[risk]}</div>
        </div>
        <Flex vertical align="flex-end">
          <div className="risk-label">Risk score</div>
          <div className="risk-score" style={{ color: base }}>{score}</div>
        </Flex>
      </Flex>
      <div className="risk-scale" role="img" aria-label={`Risk score ${score} of 100`}>
        <Slider
          value={score}
          tooltip={{ open: false }}
          keyboard={false}
          styles={{
            rail: { background: `linear-gradient(90deg, ${token.colorSuccess} 0%, ${token.colorWarning} 50%, ${token.colorError} 100%)`, borderRadius: 2 },
            track: { background: 'transparent' },
          }}
        />
      </div>
    </div>
  );
}

/** Figma "[Card] KYC screening result": dot, title, note, result tag, arrow button. */
function ScreeningResult({ title, ok }: { title: string; ok: boolean }) {
  const { token } = theme.useToken();
  return (
    <Flex align="center" gap={16} className="screen-row">
      <Flex align="center" gap={8} style={{ flex: 1, minWidth: 0 }}>
        <span className="screen-dot" style={{ background: ok ? token.colorSuccess : token.colorWarning }} />
        <Flex vertical>
          <span className="screen-title">{title}</span>
          <span className="screen-note">ID authentic, liveness passed</span>
        </Flex>
      </Flex>
      {ok
        ? <Tag variant="outlined" color="success" icon={<CircleCheck size={12} />}>No match</Tag>
        : <Tag variant="outlined" color="warning" icon={<CircleAlert size={12} />}>2 hits</Tag>}
      <Button type="text" aria-label={`Open ${title}`} icon={<ArrowRight size={16} color={token.colorPrimary} />} />
    </Flex>
  );
}

/**
 * The two cards at the top of a KYC page (Figma "Check list" and "AML Screen").
 * The risk block appears and Risk Assessment is ticked only once the AML provider has
 * returned the score; each checklist step is ticked when it is done.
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
      <Card variant="borderless">
        <Flex gap={16} align="center" wrap>
          {individual && party && (
            <Flex gap={8} align="center" style={{ flex: 1, minWidth: 220 }}>
              <Avatar size={60} icon={<User size={27} />} style={{ background: token.colorTextPlaceholder, flex: 'none' }} />
              <div className="profile">
                <b>{party.name}</b>
                <span>{party.position}</span>
                <span>{party.email ?? 'No email yet'}</span>
              </div>
            </Flex>
          )}
          <RiskRating risk={risk} />
        </Flex>
        <Divider style={{ margin: '16px 0' }} />
        <div className="card-title" style={{ marginBottom: 12 }}>Completion checklist</div>
        <Flex wrap gap={16} role="list" aria-label="Completion checklist">
          {Object.entries(done).map(([t, ok]) => (
            <span key={t} role="listitem" className="check-item" style={{ color: ok ? token.colorPrimary : token.colorTextDescription }}>
              {ok ? <SquareCheckBig size={16} /> : <Square size={16} />} {t}<span className="sr-only">{ok ? ' (done)' : ' (not done)'}</span>
            </span>
          ))}
        </Flex>
      </Card>
      <Card variant="borderless">
        <Flex justify="space-between" align="center" gap={12} style={{ marginBottom: 12 }}>
          <span className="card-title">Sanction screening</span>
          {/* AML also starts with every Request Information; the account manager can run it any time */}
          <Button color="primary" variant="filled" icon={<ShieldCheck size={16} />} loading={aml === 'running'}
            onClick={() => { k.runAml([id]); k.touch([id]); }}>
            {aml === 'running' ? 'Screening…' : aml === 'done' ? 'Rerun AML Screening' : 'Run AML Screening'}
          </Button>
        </Flex>
        <div className="screen-intro" style={{ marginBottom: aml === 'done' ? 16 : 0 }}>
          {aml === 'done' && `AML screening has been run for this ${kind}`}
          {aml === 'running' && <Flex gap={8} align="center"><Spin size="small" />AML screening is running. Results and the risk score will appear here.</Flex>}
          {aml === 'none' && `No screening has been run for this ${kind} yet`}
        </div>
        {aml === 'done' && (
          <Flex vertical gap={8}>
            {items.map((i) => <ScreeningResult key={i.t} title={i.t} ok={i.ok} />)}
          </Flex>
        )}
      </Card>
    </div>
  );
}
