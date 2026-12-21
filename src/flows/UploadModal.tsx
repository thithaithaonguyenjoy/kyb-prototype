import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Flex, Modal, Typography, Upload, theme } from 'antd';
import { Inbox, Link2, Paperclip, Trash } from 'lucide-react';
import { useKyb, nameOf } from '../state';
import { CalmSelect } from '../components/CalmSelect';
import { CalmList } from '../components/CalmList';
import { ENTITY_ID } from '../data/parties';
import { today } from '../data/dates';
import { applyUpload, canUploadTo, uploadProblem, uploadReady, type UploadItem } from '../data/logic';

type Item = UploadItem & { url: string };
const PROBLEM = { format: 'Use a PDF, PNG or JPG file', size: 'Larger than 10 MB' } as const;

/**
 * Figma "OV · Upload document" ([Modal] Upload document, 800 wide): a dragger, then one row per file
 * with its document type, Cancel / Upload. Rules in logic.ts ("upload documents").
 */
export function UploadModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const k = useKyb();
  const { token } = theme.useToken();
  const [items, setItems] = useState<Item[]>([]);
  const seq = useRef(0);

  // every opening starts empty; previews of the last session are released
  const urls = useRef<string[]>([]);
  useEffect(() => {
    if (open) return;
    urls.current.forEach((u) => URL.revokeObjectURL(u)); urls.current = []; setItems([]);
  }, [open]);

  const types = useMemo(() => k.rows.filter(canUploadTo).map((r) => ({ value: r.id, label: k.typeOf(r.id)?.name ?? r.id })), [k.rows, k.typeOf]);
  const takenBy = (type: string, uid: string) => items.some((i) => i.uid !== uid && i.type === type);
  const ready = uploadReady(items);

  const add = (f: File) => {
    // a row ticked in the table becomes the type of the next file, so "tick, then upload" needs no extra step
    const pickedFree = k.picked.find((id) => types.some((t) => t.value === id) && !items.some((i) => i.type === id));
    const item: Item = { uid: `u${++seq.current}`, name: f.name, size: f.size, url: URL.createObjectURL(f) };
    urls.current.push(item.url);
    if (!uploadProblem(item) && pickedFree && !items.some((i) => !uploadProblem(i) && !i.type)) item.type = pickedFree;
    setItems((xs) => [...xs, item]);
    return false; // keep the file here; nothing is sent until Upload
  };
  const patch = (uid: string, p: Partial<Item>) => setItems((xs) => xs.map((i) => (i.uid === uid ? { ...i, ...p } : i)));
  const remove = (uid: string) => setItems((xs) => xs.filter((i) => i.uid !== uid));

  const upload = () => {
    const ok = items.filter((i) => !uploadProblem(i) && i.type);
    k.setRows((rs) => applyUpload(rs, ok.map((i) => i.type!), today()));
    k.setFresh(ok.map((i) => i.type!));
    const n = ok.length;
    const where = k.party === ENTITY_ID ? 'this entity' : nameOf(k.party);
    k.toast('Documents uploaded', `${n} document${n === 1 ? ' was' : 's were'} added to ${where}`);
    onClose();
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      width={800}
      transitionName="calm-modal-fade"
      title="Upload Documents"
      destroyOnHidden
      className="upload-modal"
      footer={<>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="primary" disabled={!ready} onClick={upload}>Upload</Button>
      </>}
    >
      <Flex vertical gap={16} className="upload-body">
        <Upload.Dragger
          multiple
          showUploadList={false}
          accept=".pdf,.png,.jpg,.jpeg"
          beforeUpload={add}
          className="upload-dragger"
        >
          <Inbox size={48} color={token.colorPrimary} aria-hidden />
          <p className="upload-text">Drag and drop your files here, or <span className="upload-browse">Browse file</span></p>
          <p className="upload-hint">Supported file formats: .pdf, .png, .jpg. Max 10 MB per file.</p>
        </Upload.Dragger>
        <CalmList
          className="upload-list"
          items={items}
          keyOf={(i) => i.uid}
          render={(i) => {
            const problem = uploadProblem(i);
            return (
              <Flex align="center" gap={10} className="upload-row" data-file={i.name}>
                <Flex align="center" flex={1} style={{ minWidth: 0 }}>
                  <Paperclip size={14} color={problem ? token.colorError : token.colorTextDescription} aria-hidden style={{ flex: 'none' }} />
                  <span className="upload-name">
                    {problem
                      ? <Typography.Text type="danger" ellipsis={{ tooltip: i.name }}>{i.name}</Typography.Text>
                      : <Typography.Link href={i.url} target="_blank" ellipsis>{i.name}</Typography.Link>}
                  </span>
                  <Button type="text" size="small" className="upload-remove" aria-label={`Remove ${i.name}`}
                    icon={<Trash size={14} />} onClick={() => remove(i.uid)} />
                </Flex>
                <Link2 size={16} color={token.colorBorder} aria-hidden style={{ flex: 'none' }} />
                {problem
                  ? <Typography.Text type="danger" className="upload-problem">{PROBLEM[problem]}</Typography.Text>
                  : <CalmSelect<string>
                      variant="borderless"
                      style={{ width: 200 }}
                      placeholder="Select Type"
                      aria-label={`Document type for ${i.name}`}
                      value={i.type}
                      onChange={(v) => patch(i.uid, { type: v })}
                      options={types.map((t) => ({ ...t, disabled: takenBy(t.value, i.uid) }))}
                      popupMatchSelectWidth={280}
                      notFoundContent="No document type can take a file"
                    />}
              </Flex>
            );
          }}
        />
      </Flex>
    </Modal>
  );
}
