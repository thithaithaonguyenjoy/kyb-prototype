import { Tag } from 'antd';
import { STATUS_LABEL, type Status } from '../data/model';

const COLOR: Record<Status, string | undefined> = {
  none: undefined,
  pend: 'purple',
  delay: 'warning', // Sublib "[Status] Doc submission": colorWarning text, colorWarningBg, colorWarningBorder
  rev: 'processing', // colorInfo text, colorInfoBg fill, colorInfoBorder stroke (Figma Tag)
  rej: 'error',
  ok: 'success',
};

/** Status tag. A Rejected tag in the table opens "Reason for rejection". */
export function StatusTag({ s, onOpenReason }: { s: Status; onOpenReason?: () => void }) {
  if (s === 'rej' && onOpenReason) {
    return (
      <Tag
        variant="outlined"
        color={COLOR[s]}
        className="tag-button"
        role="button"
        tabIndex={0}
        title="View reason for rejection"
        onClick={onOpenReason}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpenReason(); } }}
      >
        {STATUS_LABEL[s]}
      </Tag>
    );
  }
  return <Tag variant="outlined" color={COLOR[s]}>{STATUS_LABEL[s]}</Tag>;
}
