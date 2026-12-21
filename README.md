# Aptvise KYB · Entity documents prototype

Interactive coded prototype of the document flows on the KYB entity details page, built for a Senior Product Designer portfolio. Everything runs in the browser with sample data; nothing is sent anywhere.

- **v1.0** – single-file HTML prototype, kept in [`legacy/index.html`](legacy/index.html).
- **v2** – React + TypeScript + Ant Design 6, themed with the Aptvise design system (Figma variables → antd tokens).

## Run v2 locally
```bash
npm install
npm run dev        # http://localhost:5173/kyb-prototype/
npm run build      # production build in dist/
```

## Test
With `npm run build && npx vite preview` running:
```bash
python3 tests/flows.py   # Playwright, walks through the document flows
python3 tests/cases.py   # Cases tab and related party pages
python3 tests/lifecycle.py  # status rules: documents, eKYC, AML, risk, checklist
```

## Structure
```
src/
  theme/aptvise.ts      Aptvise → antd theme (global + component tokens from Figma)
  theme/motion.css      calm motion: fades only, no bounce, no scale
  data/model.ts         sample data and domain model (document types, versions)
  data/parties.ts       related parties, their case state and documents
  data/logic.ts         status rules: every status on screen is derived here
  state.tsx             shared prototype state
  components/           CalmSelect, CalmList, StatusTag, DocViewer, OverviewCards
  flows/                DocumentTable, RequestDrawer, ManageDrawer, DocTypeModal,
                        ReviewModal, RejectionReasonModal, CasesTable, PartyPage
legacy/index.html       v1.0 prototype
```

## Flows
- **Document Requirements table**: filters, row selection, expandable document versions, rejection reasons
- **Request Information** drawer: requirements, form details, Form Delivery, request link
- **Manage Document Types** drawer: filter, search, create, update
- **Review Document**: document viewer with Verify / Reject and next-document navigation
- **View Document Type**: read-only, from document names in Request Information
- **Cases tab**: Related KYC Cases with filters, eKYC request and Request Information
- **Related party KYC pages**: individuals (eKYC, documents) and corporate shareholders (their own cases and documents)

## Design sources
Designed in Figma with the Aptvise design system and its sublibrary. See `CLAUDE.md` for links, tokens, the domain model and interaction rules.
