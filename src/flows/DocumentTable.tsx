import { useMemo } from 'react';
import { Button, Card, Flex, Table, Tag, Tooltip, Typography, theme, type TableColumnsType } from 'antd';
import { FileAddOutlined, MinusSquareOutlined, PlusSquareOutlined, SendOutlined, UploadOutlined } from '@ant-design/icons';
import { useKyb } from '../state';
import { CalmSelect } from '../components/CalmSelect';
import { StatusTag } from '../components/StatusTag';
import { STATUS_LABEL, hasDocs, type Row, type Submission } from '../data/model';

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

export function DocumentTable({ onReview, onReason, onManage, onRequest }: {
  onReview: (id: string, vi?: number) => void;
  onReason: (id: string, vi?: number) => void;
  onManage: () => void;
  onRequest: () => void;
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
      title: 'Document Type', key: 'name', fixed: 'left', width: 300,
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
        const n = rec.children?.length ?? 0;
        const open = expanded.includes(rec.row.id);
        return (
          <Flex align="center" justify="space-between" gap={12}>
            {/* a name is clickable only when there is a submitted document to review */}
            {hasDocs(rec.row)
              ? <Button type="link" className="cell-link" onClick={() => onReview(rec.row.id)}>{name}</Button>
              : <span>{name}</span>}
            {n > 0 && (
              <Button
                type="text" size="small" className="expand-btn"
                aria-expanded={open}
                aria-label={`${open ? 'Hide' : 'Show'} ${n} version${n > 1 ? 's' : ''} of ${name}`}
                icon={open ? <MinusSquareOutlined /> : <PlusSquareOutlined />}
                onClick={() => toggleExpand(rec.row.id)}
              />
            )}
          </Flex>
        );
      },
    },
    { title: 'Status', key: 's', width: 170, render: (_, rec) => <StatusTag s={rec.x.s} onOpenReason={() => onReason(rec.row.id, rec.vi)} /> },
    {
      // long emails are cut with an ellipsis; the tooltip shows the full address
      title: 'Submitted By', key: 'by', width: 200, ellipsis: { showTitle: false },
      render: (_, r) => (r.x.by && r.x.by !== '-' ? <Tooltip title={r.x.by} placement="topLeft"><span>{r.x.by}</span></Tooltip> : '-'),
    },
    { title: 'Submitted On', key: 'on', render: (_, r) => dash(r.x.on) },
    { title: 'Deadline', key: 'dl', render: (_, r) => dash(r.x.dl) },
    { title: 'Requested On', key: 'ro', render: (_, r) => dash(r.x.ro) },
    { title: 'Requested By', key: 'rb', render: (_, r) => dash(r.x.rb) },
    { title: 'Last Reviewed By', key: 'rvb', render: (_, r) => dash(r.x.rvb) },
    { title: 'Last Reviewed On', key: 'rvo', render: (_, r) => dash(r.x.rvo) },
  ];

  const filterSelect = (label: string, key: keyof typeof filters, options: string[]) => (
    <Flex vertical gap={8} style={{ width: 240 }}>
      <span id={`fl-${key}`}>{label}</span>
      <CalmSelect<string[]>
        mode="multiple"
        aria-labelledby={`fl-${key}`}
        placeholder="Please Select"
        value={filters[key]}
        onChange={(v) => { setFresh([]); setFilters({ ...filters, [key]: v }); }}
        options={options.map((o) => ({ value: o, label: o }))}
        maxTagCount={filters[key].length > 2 ? 1 : 2}
        maxTagPlaceholder={(o) => `+${o.length}`}
        showSearch={false}
        style={{ width: '100%' }}
      />
    </Flex>
  );

  const selectable = visible.filter((r) => r.s !== 'ok');

  return (
    <Card className="table-card" styles={{ body: { padding: 0 } }}>
      <Flex wrap align="center" gap={12} style={{ padding: 16 }}>
        <Typography.Title level={5} style={{ margin: 0, flex: 1, display: 'flex', alignItems: 'center', gap: 8 }}>
          Document Requirements <Tag style={{ marginInlineEnd: 0, fontWeight: 400 }}>{filtering ? `${visible.length} of ${rows.length}` : rows.length}</Tag>
        </Typography.Title>
        <Flex wrap gap={8} align="center">
          {picked.length > 0 && <span aria-live="polite" style={{ marginInlineEnd: 8 }}><b>{picked.length}</b> selected</span>}
          <Button color="primary" variant="filled" icon={<FileAddOutlined />} onClick={onManage}>Manage Document Types</Button>
          <Button color="primary" variant="filled" icon={<UploadOutlined />}>Upload Documents</Button>
          <Button color="primary" variant="filled" icon={<SendOutlined />} onClick={onRequest}>Request Information</Button>
        </Flex>
      </Flex>
      <Flex wrap align="flex-end" gap="12px 16px" style={{ padding: '0 16px 16px' }} role="group" aria-label="Filter documents">
        {filterSelect('Status', 's', Object.values(STATUS_LABEL))}
        {filterSelect('Submitted By', 'by', uniq('by'))}
        {filterSelect('Requested By', 'rb', uniq('rb'))}
        {filtering && <Button type="link" onClick={() => setFilters({ s: [], by: [], rb: [] })}>Clear filters</Button>}
      </Flex>
      <Table<Rec>
        className="doc-table"
        columns={columns}
        dataSource={data}
        pagination={false}
        scroll={{ x: 1180 }}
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
              <Button type="link" style={{ padding: 0 }} onClick={() => setFilters({ s: [], by: [], rb: [] })}>Clear filters</Button>
            </span>
          ),
        }}
      />
    </Card>
  );
}
