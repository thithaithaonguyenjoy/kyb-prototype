import { useEffect, useState } from 'react';
import { Button, Checkbox, Drawer, Flex, Input, Modal, Space, Tag, Tooltip, Typography, theme } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useKyb } from '../state';
import { CalmSelect } from '../components/CalmSelect';
import { DRAWER_WIDTH } from '../theme/aptvise';
import { inUse, type DocType } from '../data/model';
import type { DocTypeModalState } from './DocTypeModal';

type Filter = 'All' | 'Corporate' | 'Individual' | 'Inactive';

export function ManageDrawer({ open, onClose, onEdit, docTypeOpen }: {
  open: boolean;
  onClose: () => void;
  onEdit: (s: DocTypeModalState) => void;
  docTypeOpen: boolean;
}) {
  const k = useKyb();
  const { token } = theme.useToken();
  const { catalog, rows } = k;
  const [draft, setDraft] = useState<string[]>([]);
  const [filter, setFilter] = useState<Filter>('All');
  const [q, setQ] = useState('');
  const [newIds, setNewIds] = useState<string[]>([]);
  const [discard, setDiscard] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDraft(rows.map((r) => r.id)); setFilter('All'); setQ(''); setNewIds([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const current = rows.map((r) => r.id);
  const dirty = draft.length !== current.length || draft.some((id) => !current.includes(id));

  const close = (force = false) => {
    if (!force && dirty) { setDiscard(true); return; }
    onClose();
  };

  const term = q.trim().toLowerCase();
  const list = catalog
    .filter((t) => (filter === 'Inactive' ? !t.active : t.active && (filter === 'All' || t.party === filter)))
    .filter((t) => !term || t.name.toLowerCase().includes(term) || t.d.toLowerCase().includes(term));

  const save = () => {
    const added = draft.filter((id) => !current.includes(id));
    const removed = current.filter((id) => !draft.includes(id) && !inUse(rows, id));
    k.setRows((rs) => [
      ...rs.filter((r) => !removed.includes(r.id)),
      ...added.map((id) => ({ id, s: 'none' as const, by: '-', on: '-', dl: '-', ro: '-', rb: '-', rvb: '-', rvo: '-', v: [] })),
    ]);
    k.setFresh(added);
    onClose();
    k.toast('Document Requirements Updated', 'Document Requirements have been successfully updated.');
  };

  const edit = (id: string | null) => onEdit({
    id,
    onCreated: (t: DocType) => {
      setNewIds((n) => [...n, t.id]);
      if (t.active) {
        setDraft((d) => [...d, t.id]);
        if (filter !== 'All' && filter !== t.party) setFilter('All');
      } else setFilter('Inactive');
      setQ('');
    },
    onUpdated: (t: DocType) => {
      if (!t.active && !inUse(rows, t.id)) setDraft((d) => d.filter((x) => x !== t.id));
    },
  });

  return (
    <>
      <Drawer
        open={open}
        size={DRAWER_WIDTH}
        closable={{ placement: 'end' }}
        onClose={() => close()}
        keyboard={!docTypeOpen}
        title={<><div>Manage Document Types</div><Typography.Text type="secondary" style={{ fontWeight: 400 }}>{k.partyInfo?.name ?? 'Athr Corporate Services PTE. LTD.'}</Typography.Text></>}
        footer={<Flex justify="flex-end" gap={8}><Button onClick={() => close()}>Cancel</Button><Button type="primary" disabled={!dirty} onClick={save}>Update</Button></Flex>}
      >
        <section aria-labelledby="mDT">
          <div id="mDT" style={{ marginBottom: 8 }}>Document Types</div>
          <Flex gap={12} align="center" wrap>
            <Space.Compact style={{ flex: 1, minWidth: 260 }}>
              <CalmSelect<Filter>
                aria-label="Filter document types"
                value={filter}
                onChange={setFilter}
                style={{ width: 124 }}
                popupMatchSelectWidth={168}
                options={(['All', 'Corporate', 'Individual', 'Inactive'] as const).map((x) => ({ value: x, label: x }))}
              />
              <Input.Search placeholder="Search document" aria-label="Search document" allowClear value={q} onChange={(e) => setQ(e.target.value)} enterButton />
            </Space.Compact>
            <Button color="primary" variant="filled" icon={<PlusOutlined />} onClick={() => edit(null)}>Create New</Button>
          </Flex>
          <Typography.Text type="secondary" style={{ display: 'block', fontSize: 12, lineHeight: '20px', marginTop: 8 }}>
            {draft.length} document type{draft.length === 1 ? '' : 's'} required for this entity
          </Typography.Text>
          <Flex vertical style={{ marginTop: 8 }}>
            {list.length ? list.map((t) => {
              const use = inUse(rows, t.id);
              const tip = !t.active ? 'Document type is inactive' : use ? 'Document type is already in use' : '';
              const on = draft.includes(t.id);
              return (
                <Flex key={t.id} gap={12} align="flex-start" className="type-row">
                  <Tooltip title={tip || undefined} placement="topLeft">
                    <Checkbox
                      style={{ paddingTop: 3 }}
                      aria-label={`Require ${t.name}`}
                      checked={on}
                      disabled={use || !t.active}
                      onChange={(e) => setDraft((d) => (e.target.checked ? [...d, t.id] : d.filter((x) => x !== t.id)))}
                    />
                  </Tooltip>
                  <Flex vertical>
                    <span>
                      <Typography.Link onClick={() => edit(t.id)}>{t.name}</Typography.Link>
                      {newIds.includes(t.id) && <Tag bordered={false} style={{ marginInlineStart: 8, background: token.colorPrimaryBg, color: token.colorPrimary }}>New</Tag>}
                      <Tag bordered={false} style={{ marginInlineStart: 8 }}>{t.party}</Tag>
                    </span>
                    <Typography.Text type="secondary" style={{ fontSize: 12, lineHeight: '20px' }}>{t.d || 'No description'}</Typography.Text>
                  </Flex>
                </Flex>
              );
            }) : (
              <div className="select-empty">{term ? `No document types match “${q}”` : 'No document types here yet.'}</div>
            )}
          </Flex>
        </section>
      </Drawer>

      <Modal
        open={discard}
        transitionName="calm-modal-fade"
        width={448}
        closable={false}
        title="Discard your changes?"
        onCancel={() => setDiscard(false)}
        footer={<Flex justify="flex-end" gap={8}><Button onClick={() => setDiscard(false)}>Keep editing</Button><Button type="primary" onClick={() => { setDiscard(false); onClose(); }}>Discard</Button></Flex>}
      >
        The document types you selected for this entity won’t be saved.
      </Modal>
    </>
  );
}
