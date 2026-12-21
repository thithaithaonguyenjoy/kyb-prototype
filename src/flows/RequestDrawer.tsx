import { useEffect, useMemo, useState } from 'react';
import {
  Alert, Button, Checkbox, DatePicker, Drawer, Flex, Form, Input, Modal, Switch, Tag, Typography, theme,
} from 'antd';
import { ArrowLeftOutlined, ArrowRightOutlined, BankOutlined, CloseOutlined, CopyOutlined, UserOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { COUNT } from '../components/count';
import { useKyb } from '../state';
import { CalmSelect } from '../components/CalmSelect';
import { CalmList } from '../components/CalmList';
import { DRAWER_WIDTH } from '../theme/aptvise';
import { CORP_DOCS, WHY, fmt, hasDocs, type Row } from '../data/model';
import { ENTITY_ID, PARTIES, childrenOf, partyOf } from '../data/parties';

// related parties of the entity, the same people as in the Cases tab
const CONTACTS = childrenOf(ENTITY_ID).filter((p) => p.type === 'Individual').map((p) => ({ id: p.id, name: p.name, d: p.position, e: p.email }));
const CORPS = childrenOf(ENTITY_ID).filter((p) => p.type === 'Corporate').map((p) => ({ id: p.id, name: p.name, d: p.uen ?? '' }));

type ListKey = 'docs' | 'contacts' | 'corps';
type Sel = Record<ListKey, string[]>;
const initialSel = (): Sel => ({ docs: ['sof', 'lit', 'poa'], contacts: ['ira', 'zachary', 'nick'], corps: ['conroy'] });
const initialCorpDocs = (): Record<string, string[]> => ({ conroy: ['acra', 'coi', 'rom'], gmk: ['acra', 'coi'] });

export function RequestDrawer({ open, onClose, onViewDocType }: {
  open: boolean;
  onClose: () => void;
  onViewDocType: (id: string) => void;
}) {
  const k = useKyb();
  const { token } = theme.useToken();
  const { catalog, picked, typeOf, party, partyInfo } = k;
  // the entity's request covers its related parties; a related party's request covers only its own documents
  const isEntity = party === ENTITY_ID;
  const partyType = partyInfo?.type ?? 'Corporate';
  const owner = partyInfo?.name ?? 'Athr Corporate Services PTE. LTD.';
  const recipients = isEntity
    ? CONTACTS.filter((c) => c.e)
    : (partyInfo?.type === 'Individual' ? [partyInfo] : PARTIES.filter((p) => p.parent === party))
        .filter((p) => p.email).map((p) => ({ id: p.id, name: p.name, d: p.position, e: p.email }));

  const docItems = useMemo(() => catalog.filter((t) => t.active && t.party === partyType), [catalog, partyType]);
  const LISTS = {
    docs: { label: partyType === 'Individual' ? 'Personal Documents' : 'Business Documents', ph: 'Select document type', items: docItems.map((t) => ({ id: t.id, name: t.name, d: t.d })), of: false },
    contacts: { label: 'Related Individual Contacts', ph: 'Select individual', items: CONTACTS, of: true },
    corps: { label: 'Corporate Shareholders', ph: 'Select shareholder', items: CORPS, of: true },
  } as const;

  const [sel, setSel] = useState<Sel>(initialSel);
  const [corpDocs, setCorpDocs] = useState(initialCorpDocs);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [deadline, setDeadline] = useState<Dayjs | null>(null);
  const [mail, setMail] = useState(true);
  const [recipient, setRecipient] = useState<string | undefined>();
  const [tried, setTried] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [creating, setCreating] = useState(false);
  const [corpOpen, setCorpOpen] = useState<string | null>(null);
  const [corpDraft, setCorpDraft] = useState<string[]>([]);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [done, setDone] = useState<{ link: string; mail?: string } | null>(null);
  const [copied, setCopied] = useState('Copy');
  const [search, setSearch] = useState<Record<ListKey, string>>({ docs: '', contacts: '', corps: '' });

  // fresh form every time the drawer opens; selected table rows prefill Business Documents
  useEffect(() => {
    if (!open) return;
    const s = initialSel();
    const pre = picked.filter((id) => docItems.some((t) => t.id === id));
    if (pre.length) s.docs = pre;
    if (!isEntity) { s.docs = pre.length ? pre : docItems.slice(0, 1).map((t) => t.id); s.contacts = []; s.corps = []; }
    // parties ticked in the Cases tab prefill contacts and shareholders
    const cases = k.casePicked.map((id) => partyOf(id)).filter((p) => p && !p.parent);
    if (isEntity && cases.length) {
      s.contacts = cases.filter((p) => p!.type === 'Individual').map((p) => p!.id);
      s.corps = cases.filter((p) => p!.type === 'Corporate').map((p) => p!.id);
    }
    setSel(s);
    setCorpDocs(initialCorpDocs());
    setName(''); setDesc(''); setDeadline(dayjs().add(14, 'day')); setMail(true);
    setRecipient((recipients.find((c) => s.contacts.includes(c.id)) ?? recipients[0])?.e);
    setTried(false); setDirty(false); setCreating(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const touch = () => setDirty(true);
  const setList = (key: ListKey, ids: string[]) => { touch(); setSel((s) => ({ ...s, [key]: ids })); };
  const remove = (key: ListKey, id: string) => setList(key, sel[key].filter((x) => x !== id));

  const close = (force = false) => {
    if (!force && dirty) { setDiscardOpen(true); return; }
    onClose();
  };

  const noReq = !sel.docs.length && !sel.corps.length;
  const errName = tried && !name.trim();
  const errDate = tried && !deadline;
  const errRcp = tried && mail && !recipient;

  const create = () => {
    setTried(true);
    if (noReq || !name.trim() || !deadline || (mail && !recipient)) {
      document.querySelector('.request-drawer .ant-drawer-body')?.scrollTo({ top: noReq ? 0 : undefined, behavior: 'smooth' });
      return;
    }
    setCreating(true);
    window.setTimeout(() => {
      const dl = fmt(deadline.toDate()), now = fmt(new Date());
      // re-requesting keeps the old submission as a version
      k.setRows((rows) => {
        const next: Row[] = rows.map((r) => ({ ...r, v: [...r.v] }));
        sel.docs.forEach((id) => {
          let r = next.find((x) => x.id === id);
          if (!r) { r = { id, s: 'none', by: '-', on: '-', dl: '-', ro: '-', rb: '-', rvb: '-', rvo: '-', v: [] }; next.push(r); }
          if (hasDocs(r)) {
            r.v.unshift({ n: r.v.length + 1, s: r.s === 'ok' ? 'ok' : 'rej', by: r.by, on: r.on, dl: r.dl, ro: r.ro, rb: r.rb,
              rvb: r.rvb === '-' ? 'Vicky' : r.rvb, rvo: r.rvo === '-' ? now : r.rvo, why: r.why || WHY[1] });
          }
          Object.assign(r, { s: 'pend', dl, ro: now, rb: 'You', by: '-', on: '-', rvb: '-', rvo: '-' });
        });
        return next;
      });
      k.setFresh([...sel.docs]);
      k.setPicked([]);
      if (isEntity) k.setScreenNote(sel.corps.length
        ? `AML screening started for this entity and ${sel.corps.length} corporate shareholder${sel.corps.length > 1 ? 's' : ''}`
        : 'AML screening started for this entity');
      const s = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'request';
      setCreating(false);
      onClose();
      window.setTimeout(() => setDone({ link: `https://portal.aptvise.example/r/${s}-${Math.random().toString(36).slice(2, 8)}`, mail: mail ? recipient : undefined }), 260);
    }, 900);
  };

  const closeDone = () => {
    if (!done) return;
    k.toast('Request sent', done.mail ? `The request link was emailed to ${done.mail}.` : 'Share the request link with the client.');
    setDone(null);
  };

  const removeBtn = (key: ListKey, id: string, label: string) => (
    <Button type="text" size="small" className="row-remove" aria-label={`Remove ${label}`} icon={<CloseOutlined />} onClick={() => remove(key, id)} />
  );

  const renderItem = (key: ListKey) => (id: string) => {
    if (key === 'docs') {
      const t = typeOf(id);
      return (
        <Flex align="center" gap={12} className="picked-row">
          {removeBtn(key, id, t.name)}
          <Flex vertical>
            <Typography.Link onClick={() => onViewDocType(id)}>{t.name}</Typography.Link>
            <Typography.Text type="secondary" style={{ fontSize: 12, lineHeight: '20px' }}>{t.d}</Typography.Text>
          </Flex>
        </Flex>
      );
    }
    if (key === 'contacts') {
      const c = CONTACTS.find((x) => x.id === id)!;
      return (
        <Flex align="center" gap={12} className="picked-row">
          {removeBtn(key, id, c.name)}
          <span>{c.name}<Typography.Text type="secondary" style={{ fontSize: 12, marginInlineStart: 8 }}>{c.d}</Typography.Text></span>
        </Flex>
      );
    }
    const c = CORPS.find((x) => x.id === id)!;
    return (
      <Flex align="center" gap={12} className="picked-row">
        {removeBtn(key, id, c.name)}
        <BankOutlined style={{ color: token.colorPrimary, fontSize: 20 }} />
        <Flex vertical style={{ flex: 1 }}>
          <Typography.Link>{c.name}</Typography.Link>
          <Typography.Text type="secondary" style={{ fontSize: 12, lineHeight: '20px' }}><b style={{ color: token.colorText, fontWeight: 600 }}>UEN:</b> {c.d}</Typography.Text>
        </Flex>
        <Tag bordered={false} style={{ background: token.colorPrimaryBg, color: token.colorPrimary }}>{(corpDocs[id] || []).length} selected</Tag>
        <Button type="text" aria-label={`Choose documents for ${c.name}`} icon={<ArrowRightOutlined style={{ color: token.colorPrimary }} />}
          onClick={() => { setCorpDraft([...(corpDocs[id] || [])]); setCorpOpen(id); }} />
      </Flex>
    );
  };

  const picker = (key: ListKey) => {
    const L = LISTS[key];
    const n = sel[key].length;
    return (
      <div className="picker" key={key}>
        <div className="picker-row">
          <span className="picker-label">
            {L.label} <Tag bordered={false} style={{ background: token.colorPrimaryBg, color: token.colorPrimary, marginInlineEnd: 0 }}>{L.of ? `${n}/${L.items.length} selected` : `${n} selected`}</Tag>
          </span>
          <CalmSelect<string[]>
            mode="multiple"
            aria-label={L.ph}
            placeholder={L.ph}
            value={sel[key]}
            // the newest selection goes to the bottom of the list
            onChange={(v) => setList(key, v)}
            options={L.items.map((x) => ({ value: x.id, label: key === 'docs' ? x.name : <span>{x.name} <Typography.Text type="secondary" style={{ fontSize: 12 }}>{x.d}</Typography.Text></span>, search: `${x.name} ${x.d}` }))}
            showSearch={{ autoClearSearchValue: false, filterOption: (q, o) => String(o?.search ?? '').toLowerCase().includes(q.toLowerCase()) }}
            maxTagCount={0}
            // the placeholder stays visible next to the list, and hides while typing a search
            maxTagPlaceholder={() => (search[key] ? null : <span className="picker-placeholder">{L.ph}</span>)}
            searchValue={search[key]}
            onSearch={(q) => setSearch((x) => ({ ...x, [key]: q }))}
            onOpenChange={(o) => { if (!o) setSearch((x) => ({ ...x, [key]: '' })); }}
            notFoundContent={<div className="select-empty">No matches</div>}
            style={{ width: '100%' }}
            className="picker-select"
          />
        </div>
        <CalmList
          className="picked-list"
          items={sel[key]}
          keyOf={(id) => id}
          render={renderItem(key)}
          empty={<div className="picked-empty">Nothing selected yet.</div>}
        />
      </div>
    );
  };

  const corp = CORPS.find((c) => c.id === corpOpen);

  return (
    <>
      <Drawer
        className="request-drawer"
        open={open}
        size={DRAWER_WIDTH}
        closable={{ placement: 'end' }}
        onClose={() => close()}
        title={<><div>Request Information</div><Typography.Text type="secondary" style={{ fontWeight: 400 }}>{owner}</Typography.Text></>}
        footer={<Flex justify="flex-end" gap={8}><Button onClick={() => close()}>Cancel</Button><Button type="primary" loading={creating} onClick={create}>{creating ? 'Creating…' : 'Create Request'}</Button></Flex>}
      >
        <Flex vertical gap={24}>
          <Alert type="info" showIcon title={isEntity ? 'Automatic AML screening for this entity and all its corporate shareholders (if any selected) will be triggered as soon as the request is sent.' : `Automatic AML screening for ${owner} will be triggered as soon as the request is sent.`} />

          <section>
            <Typography.Title level={5} style={{ marginTop: 0, marginBottom: 16 }}>1. Select Requirements</Typography.Title>
            {tried && noReq && <Alert type="error" showIcon style={{ marginBottom: 16 }} title="Select at least one business document or corporate shareholder to request." />}
            {(isEntity ? (['docs', 'contacts', 'corps'] as const) : (['docs'] as const)).map(picker)}
          </section>

          <section>
            <Typography.Title level={5} style={{ marginTop: 0, marginBottom: 16 }}>2. Define Request Form Details</Typography.Title>
            <Form layout="vertical" requiredMark component="div">
              <Form.Item label="Form Name" required validateStatus={errName ? 'error' : undefined} help={errName ? 'Enter a form name so the client knows what this request is for.' : undefined}>
                <Input placeholder="Enter form name" maxLength={50} showCount={COUNT} value={name} onChange={(e) => { touch(); setName(e.target.value); }} />
              </Form.Item>
              <Form.Item label="Form Description">
                <Input.TextArea className="count-inside" placeholder="Enter Description" maxLength={200} showCount={COUNT} rows={3} value={desc} onChange={(e) => { touch(); setDesc(e.target.value); }} />
              </Form.Item>
              <Form.Item label="Submission Deadline" required validateStatus={errDate ? 'error' : undefined} help={errDate ? 'Choose the date the client must submit by.' : undefined}>
                <DatePicker format="DD/MM/YYYY" value={deadline} disabledDate={(d) => d.isBefore(dayjs(), 'day')} onChange={(d) => { touch(); setDeadline(d); }} style={{ width: 240 }} />
              </Form.Item>
            </Form>
          </section>

          <section>
            <Typography.Title level={5} style={{ marginTop: 0, marginBottom: 8 }}>3. Form Delivery</Typography.Title>
            <Typography.Paragraph type="secondary" style={{ marginBottom: 16 }}>A secure link will be generated automatically.</Typography.Paragraph>
            <label className="switch-label"><Switch checked={mail} onChange={(v) => { touch(); setMail(v); }} /> Send via Email</label>
            {mail && (
              <div className="delivery">
                <Form layout="vertical" component="div">
                  <Form.Item label={<span><UserOutlined /> Sender</span>} required>
                    <CalmSelect value="kycapp@athr.com" disabled options={[{ value: 'kycapp@athr.com', label: 'kycapp@athr.com' }]} />
                  </Form.Item>
                </Form>
                <ArrowRightOutlined className="delivery-arrow" aria-hidden />
                <Form layout="vertical" component="div">
                  <Form.Item label={<span><UserOutlined /> Recipient</span>} required validateStatus={errRcp ? 'error' : undefined} help={errRcp ? 'Choose who should receive the request email.' : undefined}>
                    <CalmSelect<string> placeholder="Select recipient" value={recipient} onChange={(v) => { touch(); setRecipient(v); }} options={recipients.map((c) => ({ value: c.e!, label: c.e! }))} />
                  </Form.Item>
                </Form>
              </div>
            )}
          </section>
        </Flex>

        {/* nested drawer on top of a drawer uses the same width */}
        <Drawer
          open={!!corp}
          size={DRAWER_WIDTH}
          push={false}
          closable={{ placement: 'end' }}
          onClose={() => setCorpOpen(null)}
          title={corp && (
            <Flex align="flex-start" gap={8}>
              <Button type="text" size="small" aria-label="Back" icon={<ArrowLeftOutlined />} onClick={() => setCorpOpen(null)} style={{ marginTop: 1 }} />
              <div><div>{corp.name}</div><Typography.Text type="secondary" style={{ fontWeight: 400 }}>UEN: {corp.d}</Typography.Text></div>
            </Flex>
          )}
          footer={<Flex justify="flex-end" gap={8}>
            <Button onClick={() => setCorpOpen(null)}>Cancel</Button>
            <Button type="primary" onClick={() => { setCorpDocs((c) => ({ ...c, [corpOpen!]: corpDraft })); touch(); setCorpOpen(null); }}>Save</Button>
          </Flex>}
        >
          <Flex vertical gap={24}>
            <Alert type="info" showIcon title="Choose which documents this shareholder must submit. AML screening runs on it automatically." />
            <section>
              <Typography.Title level={5} style={{ marginTop: 0, marginBottom: 8 }}>Documents to request</Typography.Title>
              <Checkbox.Group value={corpDraft} onChange={(v) => setCorpDraft(v as string[])} style={{ display: 'flex', flexDirection: 'column' }}>
                {CORP_DOCS.map((d) => <Checkbox key={d.id} value={d.id} className="check-row">{d.name}</Checkbox>)}
              </Checkbox.Group>
            </section>
          </Flex>
        </Drawer>
      </Drawer>

      <Modal
        open={discardOpen}
        transitionName="calm-modal-fade"
        width={448}
        title="Discard this request?"
        closable={false}
        onCancel={() => setDiscardOpen(false)}
        footer={<Flex justify="flex-end" gap={8}><Button onClick={() => setDiscardOpen(false)}>Keep editing</Button><Button type="primary" onClick={() => { setDiscardOpen(false); onClose(); }}>Discard</Button></Flex>}
      >
        Your selections and form details will be lost.
      </Modal>

      <Modal
        open={!!done}
        transitionName="calm-modal-fade"
        width={448}
        title="Request Link Created"
        onCancel={closeDone}
        footer={<Button type="primary" onClick={closeDone}>Close</Button>}
      >
        <p>Copy and save this link now. You won’t be able to retrieve it again. This link expires in 1 month.</p>
        <Flex align="center" gap={8} className="link-box">
          <code>{done?.link}</code>
          <Button size="small" icon={<CopyOutlined />} onClick={async () => {
            try { await navigator.clipboard.writeText(done?.link ?? ''); setCopied('Copied'); } catch { setCopied('Copy failed'); }
            window.setTimeout(() => setCopied('Copy'), 1600);
          }}>{copied}</Button>
        </Flex>
        <p style={{ marginBottom: 0 }}>{done?.mail ? <>A request email has also been sent to <b>{done.mail}</b>.</> : 'No email was sent. Share the link with the client yourself.'}</p>
      </Modal>
    </>
  );
}
