import type { ReactNode } from 'react';
import { Flex, Tag } from 'antd';
import { Minus, Plus } from 'lucide-react';

/**
 * Pieces of the Sublib "[Section]" components shared by the Documents and Cases tables.
 */

/** Section title row: 16/24 semibold title (padding 16), count tag, buttons 18px apart. */
export function SectionHeader({ title, count, picked = 0, actions }: {
  title: string;
  count: ReactNode;
  picked?: number;
  actions: ReactNode;
}) {
  return (
    <Flex wrap align="center" className="section-header">
      <h2 className="section-title">{title}</h2>
      <Tag className="count-tag">{count}</Tag>
      <Flex wrap align="center" justify="flex-end" gap={18} style={{ flex: 1, paddingBlock: 12 }}>
        {picked > 0 && <span aria-live="polite"><b>{picked}</b> selected</span>}
        {actions}
      </Flex>
    </Flex>
  );
}

/** Filter "Form Item": medium label with 8px below, 224px field. */
export function FilterItem({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return (
    <div className="filter-item">
      <span id={id} className="filter-label">{label}</span>
      {children}
    </div>
  );
}

/** "Row Expand Button": 16px square, 1px table border, radius 6, 12px plus / minus. */
export function ExpandButton({ open, label, onClick }: { open: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" className="row-expand" aria-expanded={open} aria-label={label} onClick={onClick}>
      {open ? <Minus size={12} /> : <Plus size={12} />}
    </button>
  );
}
