import { useState } from 'react';
import { Button, Flex, Layout, Tabs, Typography, theme } from 'antd';
import {
  ApartmentOutlined, ArrowLeftOutlined, EllipsisOutlined, FileTextOutlined,
  LogoutOutlined, MenuFoldOutlined, SettingOutlined,
} from '@ant-design/icons';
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
import { ReviewModal } from './flows/ReviewModal';
import { RejectionReasonModal } from './flows/RejectionReasonModal';

export default function App() {
  const k = useKyb();
  const { token } = theme.useToken();
  const [requestOpen, setRequestOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [review, setReview] = useState<{ id: string; vi?: number } | null>(null);
  const [reason, setReason] = useState<{ id: string; vi?: number } | null>(null);
  const [docType, setDocType] = useState<DocTypeModalState | null>(null);

  const table = {
    onReview: (id: string, vi?: number) => setReview({ id, vi }),
    onReason: (id: string, vi?: number) => setReason({ id, vi }),
    onManage: () => setManageOpen(true),
    onRequest: () => setRequestOpen(true),
  };

  return (
    <>
      <div className="strip">
        <b>Aptvise KYB · Entity documents</b>
        <span>Interactive prototype with sample data. Use “Simulate” to play the client, Didit and the AML provider.</span>
        <span className="strip-actions"><SimulateMenu /><Button ghost size="middle" onClick={k.reset}>Reset prototype</Button></span>
      </div>
      <Layout style={{ minHeight: 'calc(100vh - 41px)' }}>
        <Layout.Sider width={72} theme="light" className="side">
          <Flex vertical align="center" gap={8} style={{ height: '100%', padding: '16px 8px' }}>
            <Button type="text" aria-label="Collapse menu" icon={<MenuFoldOutlined />} />
            <span className="side-nav is-on"><ApartmentOutlined />Entities</span>
            <span style={{ flex: 1 }} />
            <span className="logo" aria-hidden="true">A</span>
            <Button type="text" aria-label="Settings" icon={<SettingOutlined />} />
            <Button type="text" aria-label="Log out" icon={<LogoutOutlined />} />
          </Flex>
        </Layout.Sider>
        <Layout>
          <header className="page-header" style={{ background: token.colorBgContainer, borderBottom: `1px solid ${token.colorBorderSecondary}` }}>
            <Flex align="center" gap={12}>
              <Button type="text" aria-label="Back to entities" icon={<ArrowLeftOutlined />} />
              <Typography.Title level={3} style={{ margin: 0, flex: 1 }}>Athr Corporate Services PTE. LTD.</Typography.Title>
              <Button color="primary" variant="outlined" icon={<FileTextOutlined />}>2 Notes</Button>
              <Button aria-label="More actions" icon={<EllipsisOutlined />} />
            </Flex>
            <Flex wrap gap="4px 24px" className="meta">
              <span><b>UEN:</b> 123456789F</span>
              <span><b>Country:</b> 🇸🇬 Singapore</span>
              <span><b>Account Manager:</b> Joe Doe</span>
              <span><b>Business Profile:</b> <Typography.Link>View File</Typography.Link></span>
            </Flex>
            <Tabs
              defaultActiveKey="kyc"
              tabBarStyle={{ margin: 0 }}
              items={['Overview', 'Officers', 'Shareholders', 'KYC / KYB', 'Contacts'].map((l) => ({ key: l === 'KYC / KYB' ? 'kyc' : l, label: l }))}
            />
          </header>
          <Layout.Content style={{ padding: '20px 24px 48px' }}>
            {k.party === ENTITY_ID ? (
              <Flex vertical gap={16}>
                <Typography.Title level={4} style={{ margin: 0 }}>Overall</Typography.Title>
                <OverviewCards />
                <Tabs
                  activeKey={k.view.tab}
                  onChange={(t) => k.go({ tab: t as 'cases' | 'docs' })}
                  tabBarStyle={{ margin: 0 }}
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
      <ReviewModal target={review} onClose={() => setReview(null)} />
      <RejectionReasonModal target={reason} onClose={() => setReason(null)} />
    </>
  );
}
