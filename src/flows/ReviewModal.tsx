import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Flex, Input, Modal, Typography, theme } from 'antd';
import { CheckCircleFilled, CheckOutlined, CloseOutlined, ExclamationCircleOutlined, InfoCircleFilled } from '@ant-design/icons';
import { COUNT } from '../components/count';
import { useKyb } from '../state';
import { StatusTag } from '../components/StatusTag';
import { DocViewer, type ViewerAction } from '../components/DocViewer';
import { WHY, fmt, hasDocs } from '../data/model';

type RV = { id: string; vi?: number; zoom: number; page: number; rot: number; done?: boolean };
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

/**
 * Review Document: verify or reject the latest version, then move on to the next document
 * waiting for review. Header, note and the viewer frame stay put; only the page fades
 * (out 280ms, in 420ms). The note keeps its place and only changes colour and text.
 */
export function ReviewModal({ target, onClose }: { target: { id: string; vi?: number } | null; onClose: () => void }) {
  const k = useKyb();
  const { token } = theme.useToken();
  const { rows, match, typeOf } = k;
  const [rv, setRv] = useState<RV | null>(null);
  const [switching, setSwitching] = useState(false);
  const [moving, setMoving] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState('');
  const viewer = useRef<HTMLDivElement>(null);
  const rvRef = useRef<RV | null>(null);
  rvRef.current = rv;

  useEffect(() => {
    setRv(target ? { id: target.id, vi: target.vi, zoom: 100, page: 1, rot: 0 } : null);
    setSwitching(false); setMoving(false);
  }, [target]);

  const navList = rows.filter((r) => match(r) && hasDocs(r));
  const pos = (id: string) => rows.findIndex((r) => r.id === id);
  // previous / next in table order, even if the current one has just dropped out of the filter
  const neighbour = (dir: 1 | -1) => {
    if (!rv) return undefined;
    const me = pos(rv.id);
    const c = navList.filter((r) => (dir > 0 ? pos(r.id) > me : pos(r.id) < me));
    return dir > 0 ? c[0] : c[c.length - 1];
  };

  const fadeParts = () => [...(viewer.current?.querySelectorAll<HTMLElement>('.fade-part') ?? [])];
  const swapTo = async (next: RV) => {
    if (calm()) { setRv(next); return; }
    const outs = fadeParts().map((e) => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, easing: 'ease-in', fill: 'forwards' }));
    await Promise.all(outs.map((a) => a.finished));
    setRv(next);
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    viewer.current?.querySelector('.viewer-body')?.scrollTo(0, 0);
    // React keeps the same nodes, so start the fade-in first, then drop the held fade-out
    const ins = fadeParts().map((e) => e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' }));
    outs.forEach((a) => a.cancel());
    await Promise.all(ins.map((a) => a.finished));
  };

  const step = async (dir: 1 | -1) => {
    if (switching || !rv) return;
    const nx = neighbour(dir);
    if (!nx) return;
    setSwitching(true);
    await swapTo({ id: nx.id, zoom: rv.zoom, page: 1, rot: 0 });
    setSwitching(false);
  };

  /** After Verify / Reject: wait ~1.2s, then move to the next document waiting for review. */
  const afterDecision = async (decidedId: string, nextRows: typeof rows) => {
    setSwitching(true);
    const list = nextRows.filter((r) => match(r) && hasDocs(r));
    const p = (id: string) => nextRows.findIndex((r) => r.id === id);
    const waiting = list.filter((r) => r.s === 'rev' && r.id !== decidedId);
    const nx = waiting.find((r) => p(r.id) > p(decidedId)) || waiting[0];
    if (!nx) { setRv((x) => (x ? { ...x, done: true } : x)); setSwitching(false); return; }
    setMoving(true);
    await wait(calm() ? 0 : 1200);
    setMoving(false);
    const cur = rvRef.current;
    if (!cur) { setSwitching(false); return; }
    await swapTo({ id: nx.id, zoom: cur.zoom, page: 1, rot: 0 });
    setSwitching(false);
  };

  const decide = (patch: { s: 'ok' | 'rej'; why?: string }) => {
    if (!rv) return;
    const id = rv.id;
    const next = rows.map((r) => (r.id === id ? { ...r, ...patch, rvb: 'You', rvo: fmt(new Date()) } : r));
    k.setRows(next);
    k.setFresh([id]);
    if (patch.s === 'ok') k.setPicked(k.picked.filter((x) => x !== id));
    const name = typeOf(id).name;
    k.toast(patch.s === 'ok' ? 'Document Verified' : 'Document Rejected', `${name} has been ${patch.s === 'ok' ? 'verified' : 'rejected'}.`);
    void afterDecision(id, next);
  };

  const onPage = useCallback((p: number) => setRv((x) => (x && x.page !== p ? { ...x, page: p } : x)), []);
  const onAction = (a: ViewerAction, w: number) => setRv((x) => {
    if (!x) return x;
    if (a === 'last') return { ...x, vi: 0, page: 1, rot: 0 };
    if (a === 'in') return { ...x, zoom: Math.min(200, x.zoom + 25) };
    if (a === 'out') return { ...x, zoom: Math.max(50, x.zoom - 25) };
    if (a === 'fit') return { ...x, zoom: Math.max(50, Math.min(200, Math.round((w / 720) * 100))), rot: 0 };
    return { ...x, rot: (x.rot + 90) % 360 };
  });

  const r = rv && rows.find((x) => x.id === rv.id);
  const latest = rv?.vi === undefined;
  const x = r && (latest ? r : r.v[rv!.vi!]);
  const n = r && x ? (latest ? r.v.length + 1 : (x as { n: number }).n) : 0;
  const t = r ? typeOf(r.id) : null;

  // one note under the header: same place, only colour and text change, height hugs the text
  let kind: 'info' | 'rej' | 'ok' | 'muted' = 'muted';
  let text: React.ReactNode = null;
  if (x && r) {
    const older = latest ? r.v.length : 0;
    if (x.s === 'rej') { kind = 'rej'; text = <><b>Rejected by {x.rvb && x.rvb !== '-' ? x.rvb : 'Vicky'} on {x.rvo && x.rvo !== '-' ? x.rvo : '-'}.</b> {x.why || WHY[0]}</>; }
    else if (x.s === 'ok') { kind = 'ok'; text = <b>Verified by {x.rvb} on {x.rvo}.</b>; }
    else if (hasDocs(x)) { kind = 'info'; text = <><b>Waiting for your review.</b> This is version {n}{older ? `; ${older} earlier version${older > 1 ? 's were' : ' was'} rejected` : ''}.</>; }
    else { kind = 'muted'; text = <><b>Waiting for the client.</b> No new file has been submitted for this document yet.</>; }
    if (rv?.done) text = <>{text} <b>All caught up</b>: nothing else is waiting for review.</>;
  }
  const noteColor = {
    info: { bg: token.colorInfoBg, bd: token.colorInfoBorder, ic: token.colorInfo },
    rej: { bg: token.colorErrorBg, bd: token.colorErrorBorder, ic: token.colorError },
    ok: { bg: token.colorSuccessBg, bd: token.colorSuccessBorder, ic: token.colorSuccess },
    muted: { bg: token.colorBgLayout, bd: token.colorBorderSecondary, ic: token.colorTextDescription },
  }[kind];

  const left = navList.filter((row) => row.s === 'rev').length;
  const canDecide = latest && x?.s === 'rev';

  return (
    <>
      <Modal
        open={!!x}
        transitionName="calm-modal-fade"
        width={1024}
        style={{ top: 40, paddingBottom: 0 }}
        onCancel={onClose}
        keyboard={!rejectOpen}
        title={t && (
          <Flex align="flex-start" gap={16} style={{ paddingInlineEnd: 40 }}>
            <div style={{ flex: 1 }}>
              <div>Review Document</div>
              <Typography.Text type="secondary" style={{ fontWeight: 400 }}>{t.name}{latest ? '' : ` · Version ${n}`}</Typography.Text>
            </div>
            {x && <StatusTag s={x.s} />}
          </Flex>
        )}
        styles={{
          container: { height: 'calc(100vh - 80px)', display: 'flex', flexDirection: 'column', padding: 24 },
          body: { flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 16 },
        }}
        footer={
          <Flex justify="space-between" gap={8} wrap>
            <Flex gap={8} align="center">
              <Button style={{ minWidth: 100 }} disabled={switching || !neighbour(-1)} onClick={() => step(-1)}>Previous</Button>
              <Button style={{ minWidth: 100 }} disabled={switching || !neighbour(1)} onClick={() => step(1)}>Next</Button>
              <Typography.Text type="secondary" style={{ fontSize: 12, marginInlineStart: 8 }} aria-live="polite">
                {moving ? 'Moving to the next document…' : left ? `${left} waiting for review` : 'Nothing left to review'}
              </Typography.Text>
            </Flex>
            {canDecide && (
              <Flex gap={8}>
                <Button color="danger" variant="filled" icon={<CloseOutlined />} disabled={switching} onClick={() => { setReason(''); setRejectOpen(true); }} style={{ minWidth: 100 }}>Reject</Button>
                <Button icon={<CheckOutlined />} disabled={switching} onClick={() => decide({ s: 'ok' })} className="btn-success" style={{ minWidth: 100 }}>Verify</Button>
              </Flex>
            )}
          </Flex>
        }
      >
        {x && t && r && (
          <>
            <div className="review-note" style={{ background: noteColor.bg, borderColor: noteColor.bd }}>
              {kind === 'ok'
                ? <CheckCircleFilled style={{ color: noteColor.ic }} />
                : <InfoCircleFilled style={{ color: noteColor.ic }} />}
              <div>{text}</div>
            </div>
            <DocViewer
              ref={viewer}
              doc={{ t, x, n, latest, prev: latest && r.v[0] ? { n: r.v[0].n, s: r.v[0].s } : undefined }}
              zoom={rv!.zoom}
              rot={rv!.rot}
              page={rv!.page}
              onPage={onPage}
              onAction={onAction}
            />
          </>
        )}
      </Modal>

      <Modal
        open={rejectOpen}
        transitionName="calm-modal-fade"
        width={448}
        closable={false}
        title={<Flex gap={12} align="center"><ExclamationCircleOutlined style={{ color: token.colorWarning, fontSize: 22 }} />Reject Document?</Flex>}
        onCancel={() => setRejectOpen(false)}
        footer={<Flex justify="flex-end" gap={8}>
          <Button onClick={() => setRejectOpen(false)}>Cancel</Button>
          <Button type="primary" disabled={!reason.trim()} onClick={() => { setRejectOpen(false); decide({ s: 'rej', why: reason.trim() }); }}>Reject</Button>
        </Flex>}
      >
        <p style={{ paddingInlineStart: 34, margin: '0 0 12px' }}>Please enter a reason for this rejection</p>
        <div style={{ marginBottom: 8 }}>Reason for rejection <span style={{ color: token.colorError }}>*</span></div>
        <Input.TextArea className="count-inside" autoFocus maxLength={500} showCount={COUNT} rows={4} placeholder="e.g., Document is unreadable, expired ID..." value={reason} onChange={(e) => setReason(e.target.value)} />
      </Modal>
    </>
  );
}
