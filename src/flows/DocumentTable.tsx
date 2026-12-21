import { useMemo } from 'react';
import { Button, Card, Flex, Table, Tag, Tooltip, theme, type TableColumnsType } from 'antd';
import { FileCog, Send, Upload } from 'lucide-react';
import { ExpandButton, SectionHeader, FilterItem } from '../components/Section';
import { useKyb } from '../state';
import { CalmSelect } from '../components/CalmSelect';
import { StatusTag } from '../components/StatusTag';
import { STATUS_LABEL, hasDocs, type Row, type Submission } from '../data/model';
import { noDocFilters, pickFilter } from '../data/logic';

type Rec = {
  key: string;
  kind: 'main' | 'ver';
  row: Row;
  x: Submission;
  /** index in row.v; undefined = the current (latest) submission */
  vi?: number;
  n?: number;
  latest?: boolean;
  children?: Rec[];
};

export function DocumentTable({ onReview, onReason, onManage, onRequest, onUpload }: {
  onReview: (id: string, vi?: number) => void;
  onReason: (id: string, vi?: number) => void;
  onManage: () => void;
  onRequest: () => void;
  onUpload: () => void;
}) {
  const k = useKyb();
  const { token } = theme.useToken();
  const { rows, match, filters, setFilters, filtering, picked, setPicked, expanded, setExpanded, fresh, setFresh, typeOf } = k;

  const visible = rows.filter(match);
  const uniq = (key: 'by' | 'rb') => [...new Set(rows.map((r) => r[key]).filter((v) => v && v !== '-'))].sort((a, b) => a.localeCompare(b));

  const data: Rec[] = useMemo(() => visible.map((r) => {
    const cur = hasDocs(r);
    const versions: Rec[] = [];
    // every submitted document is a version in its drawer, newest first
    if (cur) versions.push({ key: `${r.id}:latest`, kind: 'ver', row: r, x: r, n: r.v.length + 1, latest: true });
    r.v.forEach((x, i) => versions.push({ key: `${r.id}:${i}`, kind: 'ver', row: r, x, vi: i, n: x.n, latest: !cur && i === 0 }));
    return { key: r.id, kind: 'main', row: r, x: r, children: versions.length ? versions : undefined };
  }), [visible]);

  const toggleExpand = (id: string) => {
    setFresh([]);
    setExpanded(expanded.includes(id) ? expanded.filter((x) => x !== id) : [...expanded, id]);
  };

  const dash = (v?: string) => v || '-';
  const columns: TableColumnsType<Rec> = [
    {
      title: 'Document Type', key: 'name', fixed: 'left', width: 224, ellipsis: true,
      render: (_, rec) => {
        const name = typeOf(rec.row.id).name;
        if (rec.kind === 'ver') {
          return (
            <span className="ver-name">
              <Button type="link" className="cell-link" onClick={() => onReview(rec.row.id, rec.vi)}>Version {rec.n}</Button>
              {rec.latest && <Tag bordered={false} style={{ background: token.colorPrimaryBg, color: token.colorPrimary, marginInlineStart: 8 }}>Latest</Tag>}
            </span>
          );
        }
        // a name is clickable only when there is a submitted document to review
        return hasDocs(rec.row)
          ? <Button type="link" className="cell-link" onClick={() => onReview(rec.row.id)}>{name}</Button>
          : <span>{name}</span>;
      },
    },
    {
      // Figma "Expansion": its own 48px column with the Row Expand Button
      title: '', key: 'expand', fixed: 'left', width: 48, className: 'cell-expand',
      render: (_, rec) => {
        if (rec.kind === 'ver') return null;
        const n = rec.children?.length ?? 0;
        if (!n) return null;
        const name = typeOf(rec.row.id).name;
        const open = expanded.includes(rec.row.id);
        return <ExpandButton open={open} label={`${open ? 'Hide' : 'Show'} ${n} version${n > 1 ? 's' : ''} of ${name}`} onClick={() => toggleExpand(rec.row.id)} />;
      },
    },
    { title: 'Status', key: 's', width: 200, render: (_, rec) => <StatusTag s={rec.x.s} onOpenReason={() => onReason(rec.row.id, rec.vi)} /> },
    {
      // long emails are cut with an ellipsis; the tooltip shows the full address
      title: 'Submitted By', key: 'by', width: 200, ellipsis: { showTitle: false },
      render: (_, r) => (r.x.by && r.x.by !== '-' ? <Tooltip title={r.x.by} placement="topLeft"><span>{r.x.by}</span></Tooltip> : '-'),
    },
    { title: 'Submitted On', key: 'on', width: 132, ellipsis: true, render: (_, r) => dash(r.x.on) },
    { title: 'Deadline', key: 'dl', width: 132, ellipsis: true, render: (_, r) => dash(r.x.dl) },
    { title: 'Requested On', key: 'ro', width: 132, ellipsis: true, render: (_, r) => dash(r.x.ro) },
    { title: 'Requested By', key: 'rb', width: 132, ellipsis: true, render: (_, r) => dash(r.x.rb) },
    { title: 'Last Reviewed By', key: 'rvb', width: 132, ellipsis: true, render: (_, r) => dash(r.x.rvb) },
    { title: 'Last Reviewed On', key: 'rvo', width: 132, ellipsis: true, render: (_, r) => dash(r.x.rvo) },
  ];

  const filterSelect = (label: string, key: keyof typeof filters, options: string[]) => (
    <FilterItem label={label} id={`fl-${key}`}>
      <CalmSelect<string[]>
        mode="multiple"
        aria-labelledby={`fl-${key}`}
        placeholder="Please Select"
        value={filters[key]}
        // selecting every option resets the filter (logic.ts pickFilter)
        onChange={(v) => { setFresh([]); setFilters({ ...filters, [key]: pickFilter(v, options) }); }}
        options={options.map((o) => ({ value: o, label: o }))}
        maxTagCount={filters[key].length > 2 ? 1 : 2}
        maxTagPlaceholder={(o) => `+${o.length}`}
        showSearch={false}
        style={{ width: '100%' }}
      />
    </FilterItem>
  );

  const selectable = visible.filter((r) => r.s !== 'ok');

  return (
    <Card className="table-card" styles={{ body: { padding: 0 } }}>
      <SectionHeader
        title="Document Requirements"
        count={filtering ? `${visible.length} of ${rows.length}` : rows.length}
        picked={picked.length}
        actions={<>
          <Button color="primary" variant="filled" icon={<FileCog size={16} />} onClick={onManage}>Manage Document Types</Button>
          <Button color="primary" variant="filled" icon={<Upload size={16} />} onClick={onUpload}>Upload Documents</Button>
          <Button color="primary" variant="filled" icon={<Send size={16} />} onClick={onRequest}>Request Information</Button>
        </>}
      />
      <Flex wrap align="flex-end" gap={16} className="section-filter" role="group" aria-label="Filter documents">
        {filterSelect('Status', 's', Object.values(STATUS_LABEL))}
        {filterSelect('Submitted By', 'by', uniq('by'))}
        {filterSelect('Requested By', 'rb', uniq('rb'))}
        {filtering && <Button type="link" onClick={() => setFilters(noDocFilters())}>Clear filters</Button>}
      </Flex>
      <Table<Rec>
        className="doc-table"
        columns={columns}
        dataSource={data}
        pagination={false}
        scroll={{ x: 1500 }}
        rowClassName={(rec) => [rec.kind === 'ver' && 'ver-row', rec.kind === 'main' && fresh.includes(rec.row.id) && 'fresh-row'].filter(Boolean).join(' ')}
        expandable={{
          expandedRowKeys: expanded,
          expandIcon: () => null,
          indentSize: 0,
        }}
        rowSelection={{
          fixed: true,
          columnWidth: 48,
          selectedRowKeys: picked,
          onChange: (keys) => {
            setFresh([]);
            // keep selections hidden by the filters, replace the visible ones
            const vis = new Set(selectable.map((r) => r.id));
            setPicked([...picked.filter((id) => !vis.has(id)), ...keys.map(String).filter((id) => vis.has(id))]);
          },
          getCheckboxProps: (rec) => ({
            disabled: rec.kind === 'ver' || rec.row.s === 'ok',
            'aria-label': `Select ${typeOf(rec.row.id).name}`,
          }),
          renderCell: (_checked, rec, _i, node) => {
            if (rec.kind === 'ver') return null;
            // verified documents are locked
            if (rec.row.s === 'ok') return <Tooltip title="Verified documents can’t be selected">{node}</Tooltip>;
            return node;
          },
        }}
        locale={{
          emptyText: (
            <span style={{ color: token.colorTextDescription }}>
              No documents match these filters.{' '}
              <Button type="link" style={{ padding: 0 }} onClick={() => setFilters(noDocFilters())}>Clear filters</Button>
            </span>
          ),
        }}
      />
    </Card>
  );
}
