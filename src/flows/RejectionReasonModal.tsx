import { Button, Modal, Typography, theme } from 'antd';
import { useKyb } from '../state';
import { WHY } from '../data/model';

/** "Reason for rejection", opened from a Rejected tag in the table. */
export function RejectionReasonModal({ target, onClose }: { target: { id: string; vi?: number } | null; onClose: () => void }) {
  const { rows, typeOf } = useKyb();
  const { token } = theme.useToken();
  const r = target && rows.find((x) => x.id === target.id);
  const x = r && (target!.vi === undefined ? r : r.v[target!.vi]);
  const by = x && x.rvb && x.rvb !== '-' ? x.rvb : 'Vicky';
  const on = x && (x.rvo && x.rvo !== '-' ? x.rvo : x.on);
  return (
    <Modal
      open={!!x}
      transitionName="calm-modal-fade"
      width={448}
      title="Reason for rejection"
      onCancel={onClose}
      footer={<Button type="primary" onClick={onClose}>Close</Button>}
    >
      {x && r && (
        <>
          <p style={{ margin: '0 0 8px', padding: '8px 12px', background: token.colorBgLayout, border: `1px solid ${token.colorBorderSecondary}`, borderRadius: token.borderRadius }}>
            {x.why || WHY[0]}
          </p>
          <Typography.Text type="secondary" style={{ fontSize: 12, lineHeight: '20px' }}>
            {typeOf(r.id).name}{target!.vi === undefined ? '' : ` · Version ${'n' in x ? x.n : ''}`} · Rejected by {by} on {on}
          </Typography.Text>
        </>
      )}
    </Modal>
  );
}
