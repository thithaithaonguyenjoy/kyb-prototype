import { Button, Dropdown, type MenuProps } from 'antd';
import { DownOutlined, ExperimentOutlined } from '@ant-design/icons';
import { useKyb, nameOf } from '../state';

/**
 * Prototype-only: plays the parts that happen outside the app (the client, Didit, the AML
 * provider) for the page that is open, so the status rules can be seen working.
 * Only steps that are possible right now are enabled.
 */
export function SimulateMenu() {
  const k = useKyb();
  const id = k.party;
  const p = k.partyInfo;
  const rows = k.rows;
  const waiting = rows.filter((r) => r.s === 'pend' || r.s === 'delay').length;
  const pending = rows.filter((r) => r.s === 'pend').length;
  const e = k.cases[id].ekyc;
  const aml = k.cases[id].aml;
  const who = nameOf(id);

  const run = (fn: () => void, title: string, desc: string) => () => { fn(); k.toast(title, desc, 'info'); };
  const items: MenuProps['items'] = [
    { type: 'group', label: `As the client · ${who}`, children: [
      { key: 'submit', disabled: !waiting, label: `Client submits requested documents${waiting ? ` (${waiting})` : ''}`,
        onClick: run(() => k.simulate.clientSubmits(id), 'Documents submitted', `${waiting} document${waiting > 1 ? 's are' : ' is'} now Pending Review.`) },
      { key: 'late', disabled: !pending, label: 'Deadline passes without a submission',
        onClick: run(() => k.simulate.deadlinePasses(id), 'Deadline passed', 'Pending requests are now Submission Delayed.') },
      ...(p?.type === 'Individual' ? [
        { key: 'open', disabled: e !== 'pend', label: 'Client opens the eKYC link',
          onClick: run(() => k.simulate.ekycOpened(id), 'eKYC in progress', `${who} opened the eKYC link.`) },
        { key: 'finish', disabled: e !== 'progress', label: 'Client finishes eKYC',
          onClick: () => k.simulate.ekycFinished(id) },
      ] : []),
    ] },
    // AML is triggered by Request Information; here the provider can only answer early
    { type: 'group', label: 'As the AML provider', children: [
      { key: 'aml', disabled: aml !== 'running', label: aml === 'running' ? 'Return AML results now' : 'Return AML results (starts with Request Information)',
        onClick: () => k.simulate.amlReturnsNow(id) },
    ] },
  ];
  return (
    <Dropdown menu={{ items }} trigger={['click']} placement="bottomRight">
      <Button ghost icon={<ExperimentOutlined />}>Simulate <DownOutlined style={{ fontSize: 10 }} /></Button>
    </Dropdown>
  );
}
