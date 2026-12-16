import { useEffect, useMemo, useState } from 'react';
import { Button, Checkbox, Flex, Form, Input, Modal, Switch } from 'antd';
import { ExclamationCircleOutlined } from '@ant-design/icons';
import { COUNT } from '../components/count';
import { useKyb } from '../state';
import { CalmSelect } from '../components/CalmSelect';
import type { DocType, Party } from '../data/model';

export type DocTypeModalState = {
  /** null = create a new document type */
  id: string | null;
  /** read-only, opened from a document name in Request Information */
  view?: boolean;
  onCreated?: (t: DocType) => void;
  onUpdated?: (t: DocType) => void;
};

type Values = { name: string; party?: Party; sg: boolean; other: boolean; d: string; active: boolean };

/** Create New / Update / View Document Type, plus the update warning. */
export function DocTypeModal({ state, onClose }: { state: DocTypeModalState | null; onClose: () => void }) {
  const { catalog, setCatalog, typeOf, toast } = useKyb();
  const t = state?.id ? typeOf(state.id) : null;
  const view = !!state?.view;
  const blank: Values = { name: '', party: undefined, sg: false, other: false, d: '', active: true };
  const [v, setV] = useState<Values>(blank);
  const [orig, setOrig] = useState('');
  const [warn, setWarn] = useState(false);

  useEffect(() => {
    if (!state) return;
    const init: Values = t ? { name: t.name, party: t.party, sg: t.sg, other: t.other, d: t.d, active: t.active } : blank;
    setV(init); setOrig(JSON.stringify(init)); setWarn(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const set = (p: Partial<Values>) => setV((x) => ({ ...x, ...p }));
  const name = v.name.trim();
  const dup = !!name && catalog.some((x) => x.id !== state?.id && x.name.toLowerCase() === name.toLowerCase());
  const changed = JSON.stringify({ ...v, name, d: v.d.trim() }) !== orig;
  const ok = !!name && !dup && !!v.party && (v.sg || v.other) && (!t || changed);

  const values = useMemo(() => ({ name, party: v.party!, sg: v.sg, other: v.other, d: v.d.trim(), active: v.active }), [v, name]);

  const submit = () => {
    if (view) { onClose(); return; }
    if (!ok) return;
    if (t) { setWarn(true); return; }
    const nt: DocType = { id: `t${Date.now()}`, ...values };
    setCatalog((c) => [nt, ...c]);
    state?.onCreated?.(nt);
    toast('New Document Type Created', `${nt.name} has been successfully created.`);
    onClose();
  };

  const applyUpdate = () => {
    if (!t) return;
    const nt = { ...t, ...values };
    setCatalog((c) => c.map((x) => (x.id === t.id ? nt : x)));
    state?.onUpdated?.(nt);
    toast('Document Type Updated', `${nt.name} has been successfully updated.`);
    onClose();
  };

  return (
    <>
      <Modal
        open={!!state && !warn}
        transitionName="calm-modal-fade"
        width={600}
        style={{ top: 40 }}
        title={view ? 'View Document Type' : t ? 'Update Document Type' : 'Create New Document Type'}
        onCancel={onClose}
        footer={
          <Flex justify="space-between" align="center" wrap gap={8}>
            <label className="switch-label"><Switch disabled={view} checked={v.active} onChange={(a) => set({ active: a })} /> Set as Active</label>
            <Flex gap={8}>
              {!view && <Button onClick={onClose}>Cancel</Button>}
              <Button type="primary" disabled={!view && !ok} onClick={submit}>{view ? 'Close' : t ? 'Update' : 'Create'}</Button>
            </Flex>
          </Flex>
        }
      >
        <p style={{ marginBottom: 16 }}>{t ? 'Below information will be shown to the client when they receive the request document link' : 'Define the properties for the new document type'}</p>
        <Form layout="vertical" component="div" disabled={view} className="modal-form">
          <Form.Item label="Name" required validateStatus={dup ? 'error' : undefined} help={dup ? 'A document type with this name already exists.' : undefined}>
            <Input maxLength={80} placeholder="Name your Document Type" value={v.name} onChange={(e) => set({ name: e.target.value })} />
          </Form.Item>
          <Form.Item label="Service Type" required>
            <Input value="KYC" disabled />
          </Form.Item>
          <Form.Item label="Party Type" required>
            <CalmSelect<Party> placeholder="Select Party Type" value={v.party} onChange={(p) => set({ party: p })}
              options={[{ value: 'Corporate', label: 'Corporate' }, { value: 'Individual', label: 'Individual' }]} />
          </Form.Item>
          <Form.Item label="Nationality/ Country of Origin" required>
            <Flex gap={16} wrap>
              <Checkbox checked={v.sg} onChange={(e) => set({ sg: e.target.checked })}>🇸🇬 Singapore</Checkbox>
              <Checkbox checked={v.other} onChange={(e) => set({ other: e.target.checked })}>Other Countries</Checkbox>
            </Flex>
          </Form.Item>
          <Form.Item label="Description">
            <Input.TextArea className="count-inside" maxLength={300} showCount={COUNT} rows={3} placeholder="Enter description" value={v.d} onChange={(e) => set({ d: e.target.value })} />
          </Form.Item>
          <Form.Item label="Acceptable file type" style={{ marginBottom: 0 }}>
            <Checkbox checked disabled>PDF</Checkbox>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={warn}
        transitionName="calm-modal-fade"
        width={448}
        closable={false}
        title={<Flex gap={12} align="center"><ExclamationCircleOutlined style={{ color: '#faad14', fontSize: 22 }} />Update Document Type</Flex>}
        onCancel={() => setWarn(false)}
        footer={<Flex justify="flex-end" gap={8}><Button onClick={() => setWarn(false)}>Cancel</Button><Button type="primary" onClick={applyUpdate}>Update</Button></Flex>}
      >
        <p style={{ paddingInlineStart: 34, margin: 0 }}>These changes will only apply to new documents. Existing documents will not be affected.</p>
      </Modal>
    </>
  );
}
