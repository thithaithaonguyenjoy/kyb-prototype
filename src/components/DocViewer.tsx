import { forwardRef, useEffect, useRef } from 'react';
import { Button, Tooltip } from 'antd';
import {
  ColumnWidthOutlined, DownloadOutlined, FileOutlined, MenuOutlined, MinusOutlined, MoreOutlined,
  PlusOutlined, PrinterOutlined, RotateLeftOutlined,
} from '@ant-design/icons';
import { slug, type DocType, type Submission } from '../data/model';

export type ViewerDoc = { t: DocType; x: Submission; n: number; latest: boolean; prev?: { n: number; s: string } };
export type ViewerAction = 'in' | 'out' | 'fit' | 'rot' | 'last';

/**
 * PDF-like viewer (page, zoom, fit, rotate). The dark frame and toolbar stay put;
 * elements marked .fade-part (file name, page count, pages) are what fades when the
 * review switches documents.
 */
export const DocViewer = forwardRef<HTMLDivElement, {
  doc: ViewerDoc;
  zoom: number;
  rot: number;
  page: number;
  onPage: (p: number) => void;
  onAction: (a: ViewerAction, bodyWidth: number) => void;
}>(function DocViewer({ doc, zoom, rot, page, onPage, onAction }, ref) {
  const body = useRef<HTMLDivElement>(null);
  const has = !!doc.x.by && doc.x.by !== '-';

  useEffect(() => {
    const el = body.current;
    if (!el) return;
    const on = () => onPage(el.scrollTop > el.scrollHeight / 2 - el.clientHeight / 2 ? 2 : 1);
    el.addEventListener('scroll', on, { passive: true });
    return () => el.removeEventListener('scroll', on);
  }, [onPage, has]);

  if (!has) {
    const prev = doc.latest && doc.prev;
    return (
      <div className="viewer" ref={ref}>
        <div className="viewer-empty fade-part">
          <div>
            <FileOutlined style={{ fontSize: 40, color: '#9ca3af', marginBottom: 8 }} />
            <b style={{ display: 'block', color: '#fff' }}>{prev ? 'Waiting for a new submission' : 'No file submitted yet'}</b>
            {prev ? `Version ${prev.n} was ${prev.s === 'ok' ? 'verified' : 'rejected'}. The client hasn’t uploaded a new version yet.` : 'The client hasn’t uploaded this document.'}
            {prev && <div style={{ marginTop: 12 }}><Button onClick={() => onAction('last', 0)}>View version {prev.n}</Button></div>}
          </div>
        </div>
      </div>
    );
  }

  const W = Math.round((720 * zoom) / 100);
  const style = {
    width: W,
    fontSize: `${((14 * zoom) / 100).toFixed(1)}px`,
    transform: `rotate(${rot}deg)${rot % 180 ? ` translateY(${(W * 0.1).toFixed(0)}px)` : ''}`,
  };
  const fields: [string, string][] = [
    ['Entity name', 'Athr Corporate Services PTE. LTD.'], ['Former name, if any', ''], ['UEN', '123456789F'],
    ['Registration date', '09 SEP 2009'], ['Document reference', `${slug(doc.t.name).slice(0, 6).toUpperCase()}-${doc.n}-2026`],
    ['Submitted by', doc.x.by], ['Version', String(doc.n)], ['Status of entity', 'LIVE'],
  ];
  const act = (a: ViewerAction) => () => onAction(a, (body.current?.clientWidth ?? 752) - 32);
  const tool = (label: string, icon: React.ReactNode, a?: ViewerAction, disabled = false, tip?: string) => (
    <Tooltip title={tip}>
      <button type="button" aria-label={label} disabled={disabled} onClick={a ? act(a) : undefined}>{icon}</button>
    </Tooltip>
  );

  return (
    <div className="viewer" ref={ref}>
      <div className="viewer-bar">
        {tool('Show pages', <MenuOutlined />)}
        <span className="viewer-file fade-part">{slug(doc.t.name)}_v{doc.n}.pdf</span>
        <span className="viewer-chip fade-part" aria-live="polite">{page} / 2</span>
        <span className="viewer-sep" />
        {tool('Zoom out', <MinusOutlined />, 'out', zoom <= 50)}
        <span className="viewer-chip">{zoom}%</span>
        {tool('Zoom in', <PlusOutlined />, 'in', zoom >= 200)}
        <span className="viewer-sep" />
        {tool('Fit to width', <ColumnWidthOutlined />, 'fit')}
        {tool('Rotate', <RotateLeftOutlined style={{ transform: 'scaleX(-1)' }} />, 'rot')}
        <span style={{ flex: 1 }} />
        {tool('Download', <DownloadOutlined />, undefined, false, 'Download is not available in this prototype')}
        {tool('Print', <PrinterOutlined />, undefined, false, 'Print is not available in this prototype')}
        {tool('More', <MoreOutlined />)}
      </div>
      <div className="viewer-body fade-part" ref={body}>
        <div className="viewer-page" style={style}>
          <div className="pg-auth">Company registry extract<br />Issued electronically</div>
          <div className="pg-sample">Sample</div>
          <p style={{ marginTop: '1.2em' }}>Whilst every effort is made to keep this information accurate and up to date, the issuer accepts no liability for loss caused by any error or omission.</p>
          <h4>{doc.t.name}<small>Date: {doc.x.on}</small></h4>
          <dl>{fields.map(([k, v]) => <div key={k} style={{ display: 'contents' }}><dt>{k}</dt><dd className="c">:</dd><dd>{v}</dd></div>)}</dl>
        </div>
        <div className="viewer-page" style={style}>
          <h4 style={{ marginTop: 0 }}>Notes</h4>
          <p>{doc.t.d}.</p>
          <p>This sample page stands in for the second page of the submitted PDF. A real review would show the client’s uploaded file here.</p>
          <p style={{ marginTop: '3em' }}>______________________________<br />Authorised signatory</p>
        </div>
      </div>
    </div>
  );
});
