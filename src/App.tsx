import { useState } from 'react';
import { Avatar, Button, Flex, Layout, Tabs, Typography, theme } from 'antd';
// Aptvise Icons are Lucide icons (checked against the SVGs exported from Figma)
import { ArrowLeft, Building, CircleAlert, Ellipsis, LogOut, PanelLeftOpen, Paperclip, Settings, StickyNote } from 'lucide-react';
import { useKyb } from './state';
import { DocumentTable } from './flows/DocumentTable';
import { CasesTable } from './flows/CasesTable';
import { PartyPage } from './flows/PartyPage';
import { OverviewCards } from './components/OverviewCards';
import { SimulateMenu } from './components/SimulateMenu';
import { ENTITY_ID } from './data/parties';
import { RequestDrawer } from './flows/RequestDrawer';
import { ManageDrawer } from './flows/ManageDrawer';
import { DocTypeModal, type DocTypeModalState } from './flows/DocTypeModal';
import { UploadModal } from './flows/UploadModal';
import { ReviewModal } from './flows/ReviewModal';
import { RejectionReasonModal } from './flows/RejectionReasonModal';

export default function App() {
  const k = useKyb();
  const { token } = theme.useToken();
  const [requestOpen, setRequestOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [review, setReview] = useState<{ id: string; vi?: number } | null>(null);
  const [reason, setReason] = useState<{ id: string; vi?: number } | null>(null);
  const [docType, setDocType] = useState<DocTypeModalState | null>(null);

  const table = {
    onReview: (id: string, vi?: number) => setReview({ id, vi }),
    onReason: (id: string, vi?: number) => setReason({ id, vi }),
    onManage: () => setManageOpen(true),
    onRequest: () => setRequestOpen(true),
    onUpload: () => setUploadOpen(true),
  };

  return (
    <>
      <div className="strip">
        <b>Aptvise KYB · Entity documents</b>
        <span>Interactive prototype with sample data. Use “Simulate” to play the client, Didit and the AML provider.</span>
        <span className="strip-actions"><SimulateMenu /><Button ghost size="middle" onClick={k.reset}>Reset prototype</Button></span>
      </div>
      <Layout style={{ minHeight: 'calc(100vh - 41px)' }}>
        {/* Figma "Sidnav": 80px, white, top toggle, nav items 67px wide, org avatar, settings, log out */}
        <Layout.Sider width={80} theme="light" className="sidnav">
          <div className="sidnav-top">
            <Button type="text" aria-label="Open menu" icon={<PanelLeftOpen size={20} />} />
          </div>
          <nav className="sidnav-nav" aria-label="Main">
            <a className="sidnav-item is-on" aria-current="page"><Building size={20} />Entities</a>
          </nav>
          <div className="sidnav-bottom">
            <hr />
            <Avatar size={40} className="sidnav-org" aria-label="Athr Corporate Services">A</Avatar>
            <hr />
            <a className="sidnav-item" aria-label="Settings"><Settings size={20} /></a>
            <a className="sidnav-item" aria-label="Log out"><LogOut size={20} /></a>
          </div>
        </Layout.Sider>
        <Layout>
          {/* Figma "[Header] Entity Details": padding 20, title row, details row, page tabs */}
          <header className="page-header" style={{ background: token.colorBgContainer }}>
            <Flex align="center" gap={12} className="page-header-main">
              <Flex vertical gap={8} style={{ flex: 1, minWidth: 0 }}>
                <Flex align="center" gap={8}>
                  <Button type="text" aria-label="Back to entities" icon={<ArrowLeft size={16} />} />
                  <Typography.Title level={3} style={{ margin: 0 }}>Athr Corporate Services PTE. LTD.</Typography.Title>
                </Flex>
                <Flex wrap gap="4px 20px" className="meta">
                  <span><b>UEN:</b> 123456789F</span>
                  <span><b>Country:</b> 🇸🇬 Singapore</span>
                  <span><b>Account Manager:</b> Joe Doe</span>
                  <span className="meta-file">
                    <b>Business Profile:</b>
                    <Paperclip size={12} color={token.colorText} />
                    <Typography.Link strong>View File</Typography.Link>
                    <CircleAlert size={12} color={token.colorTextDescription} />
                  </span>
                </Flex>
              </Flex>
              <Flex gap={8}>
                <Button color="primary" variant="outlined" icon={<StickyNote size={16} />}>2 Notes</Button>
                <Button color="primary" variant="outlined" aria-label="More actions" icon={<Ellipsis size={16} />} />
              </Flex>
            </Flex>
            <Tabs
              className="kyc-tabs"
              defaultActiveKey="kyc"
              items={['Overview', 'Officers', 'Shareholders', 'KYC / KYB', 'Contacts'].map((l) => ({ key: l === 'KYC / KYB' ? 'kyc' : l, label: l }))}
            />
          </header>
          <Layout.Content style={{ padding: 20 }}>
            {k.party === ENTITY_ID ? (
              <Flex vertical gap={20}>
                <Typography.Title level={4} className="subsection-title">Overall</Typography.Title>
                <OverviewCards />
                <Tabs
                  className="kyc-tabs"
                  activeKey={k.view.tab}
                  onChange={(t) => k.go({ tab: t as 'cases' | 'docs' })}
                  items={[{ key: 'cases', label: 'Cases' }, { key: 'docs', label: 'Documents' }]}
                />
                {k.view.tab === 'cases'
                  ? <CasesTable owner={ENTITY_ID} onRequest={() => setRequestOpen(true)} />
                  : <DocumentTable {...table} />}
              </Flex>
            ) : (
              <PartyPage key={k.party} table={table} onRequest={() => setRequestOpen(true)} />
            )}
          </Layout.Content>
        </Layout>
      </Layout>

      <RequestDrawer open={requestOpen} onClose={() => setRequestOpen(false)} onViewDocType={(id) => setDocType({ id, view: true })} />
      <ManageDrawer open={manageOpen} onClose={() => setManageOpen(false)} onEdit={(s) => setDocType(s)} docTypeOpen={!!docType} />
      <DocTypeModal state={docType} onClose={() => setDocType(null)} />
      <UploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} />
      <ReviewModal target={review} onClose={() => setReview(null)} />
      <RejectionReasonModal target={reason} onClose={() => setReason(null)} />
    </>
  );
}
