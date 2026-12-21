# Aptvise KYB – Entity documents prototype

Portfolio prototype for a Senior Product Designer job search. The designer speaks Vietnamese: reply in Vietnamese.

## Sources of truth (Figma)
- KYC design file: https://www.figma.com/design/wdR2bsLvG94dNZak8YkU7d/KYC-w-Prototype (page **Prototype v2** is the cleaned-up copy; the original **Prototype** page is kept for reference)
- Design system master: https://www.figma.com/design/jR5irgUW80xN4yQnBWnSxh/Aptvise-Design-System-w-prototype
- Sublibrary (components built from the master): https://www.figma.com/design/Xl6sVwCP1IEar4OmnkRP4I/Sublib-w-prototype
- Ask before changing any component in the Sublibrary or the design system.

## Current state
- Live site (GitHub Pages, built from `main`): https://thithaithaonguyenjoy.github.io/kyb-prototype/
- **v1.0** (tag): `index.html`, a single-file prototype rebuilt by hand from Figma tokens and screenshots. Close to Figma but not pixel-identical; icons are hand-drawn stand-ins.
- **v2 (branch `rebuild/antd`)**: rebuild with React + TypeScript + **Ant Design**. The Aptvise design system is Ant Design with its own token values (Figma variables are named like antd tokens: `colorPrimary`, `controlHeight`, `Select/activeBorderColor`, `Drawer/footerPaddingInline`…). Put Aptvise into the antd theme (global + component tokens) instead of restyling components by hand; use antd components wherever one exists.
  - Stack: Vite 8, React 19, TypeScript 5.9, antd 6.7, **lucide-react** for icons. Run `npm run dev`; test with `python3 tests/flows.py` against `vite preview`.
  - Theme: `src/theme/aptvise.ts`, values read from the Figma variable collections (seed, map, alias, components) and effect styles of the design system master.
  - Motion: `src/theme/motion.css`. Use `transitionName="calm-fade"` on Select (via `CalmSelect`) and `transitionName="calm-modal-fade"` on every Modal. Use keyframe animations, not CSS transitions, for enter/leave: a popup only unmounts when its animation ends.
  - Dropdowns: always use `CalmSelect` (hover-out close, 300ms fade) instead of a bare antd `Select`.
  - **Icons: Aptvise Icons are Lucide icons** (the SVG exported from Figma for `upload` is Lucide `upload` at 16px, stroke 2 scaled). Use `lucide-react` with the size from Figma (16 in buttons and cells, 20 in the side nav, 12 in tags, the breadcrumb separator and the Select suffix); never `@ant-design/icons`.
  - Sublib values that differ from the master's tokens, set in the theme: buttons are Medium (500); cards and sections radius 12 (borderRadiusXL), padding 16; tabs 8px vertical padding, 32px gutter; tags 22px tall.
  - Layout (Figma "[Page] Entity Details"): side nav 80px; header and content padding 20; blocks 20px apart; tab bars 20px side padding; table rows and headers 54px (two-line headers stay 54px); fixed left columns always show their shadow.
  - Notification: leave `Notification/color*Bg` unset. Figma's `transparent` means "no tint", but in antd 6 these tokens paint the whole notice and made toasts see-through.
  - Links: KYC screens use `colorPrimaryText` for document names and versions (Figma), set as `colorLink` on the Button and Typography component tokens. Status tags are `variant="outlined"`. The required `*` sits after the label.
  - Publishing: GitHub Pages serves `main` from the root, which only works for v1. Before merging v2, decide how to publish the build: a GitHub Actions workflow (the designer switches Pages to "GitHub Actions") or a built `docs/` folder (Pages source `/docs`).

## Working conventions
- **`main` is the stable version**: it is what GitHub Pages serves and what the portfolio links to. Only finished, working changes go into `main`.
- **Big or multi-step work gets its own branch**, named by purpose: `rebuild/…`, `feat/…`, `fix/…` (for example `rebuild/antd`, `feat/cases-tab`, `fix/review-note-spacing`). Merge into `main` when done, then delete the branch.
- **Small one-shot fixes** (copy, spacing) may be committed straight to `main`.
- **Commits**: one change per commit, message says where and what, for example `Review modal: note hugs its text`.
- **Tags mark milestones**: `v1.0` = single-file HTML prototype; `v2.0` = Ant Design rebuild with all flows.
- **New feedback from the designer becomes a rule in this file**, in the same commit as the code change.

## Design tokens in use (from Figma variables)
- Font Inter. Body 14/22, small 12/20, large 16/24, H3 24/32.
- colorPrimary #3730a3, colorPrimaryBg #eeecfb, colorText #1f2937, colorTextSecondary #4b5563, colorTextDescription #6b7280, placeholder #b0b4bc
- colorBorder #d2d5db, colorBorderSecondary #e8eaed, colorSplit #eeeff1, colorBgLayout #f3f4f5, table header #fafbfc
- Success #16ab7d / bg #e6fff7, Error #e02424 / bg #fff2f2, Info #1677ff / bg #e6f4ff / border #91caff, Warning #faad14
- Radius 6 (controls), 8 (cards, modals), control height 32, drawer width 736.
- Shadow (boxShadowSecondary): 0 6 16 #00000014, 0 3 6 -4 #0000001f, 0 9 28 8 #0000000d

## Flows that exist
1. **Document Requirements table**: filters (Status, Submitted By, Requested By; multi-select with chips), row selection (Verified rows locked), expandable versions, Rejected tag opens "Reason for rejection".
2. **Request Information drawer**: searchable multi-selects for Business Documents, Related Individual Contacts, Corporate Shareholders (nested drawer, same 736px width); form details (Form Name 0/50, Description 0/200, Submission Deadline required); **Form Delivery** (Send via Email switch, Sender fixed `kycapp@athr.com`, Recipient single select) → "Request Link Created" modal → toast. Selected table rows prefill Business Documents.
3. **Manage Document Types drawer**: filter All/Corporate/Individual/Inactive + search; in-use types are checked and disabled (tooltip); inactive types disabled (tooltip); Create New / Update modal (duplicate-name check) → update warning → toast; Update applies to the table.
4. **Review Document modal** (open by clicking a document type name in the table): PDF-like viewer (page, zoom, fit, rotate), Verify / Reject (reason required). After a decision it moves to the next document waiting for review; Previous / Next for manual navigation.
5. **View Document Type** (read-only) from document names inside the Request Information drawer.
6. **Cases tab** (Figma "02 · Cases (KYB)"): Related KYC Cases table (fixed left: selection 48, party icon 48, name 176, expand 48) with filters (Party Type, Nationality/Country of Origin, KYC Status, Risk Level), row selection, Request eKYC (only individuals with an email who haven't started eKYC; disabled with a tooltip otherwise, others in a mixed selection are skipped and the toast says so), Request Information (ticked parties prefill contacts and shareholders). Empty state "No Related Party".
7. **Related party KYC pages** (Figma "03 · KYC — Individual", "04 · KYC — Corporate shareholder"), opened from a party name; breadcrumb Overall › shareholder › person. Individual: profile + risk, sanction screening (PEP, Sanctions, Adverse Media), eKYC card following the eKYC lifecycle (Send / Resend, disabled without an email), its own Document Requirements. Corporate shareholder: Cases (its UBOs and representatives) and Document tabs. Pages have a URL hash (`#/party/<id>/<tab>`), so the browser Back button works.
8. **Upload Documents** (Figma "OV · Upload document", 800 wide; button in the Document Requirements header): the account manager uploads files on the client's behalf. Dragger (PDF/PNG/JPG, max 10 MB; other files stay in the list in red with the reason and are skipped), one row per file with its **document type** (borderless select; Verified types are not offered; one type takes one file; a ticked table row fills the type of the next file). Upload is enabled once every accepted file has a type → each becomes the latest version (Pending Review, submitted by You; an earlier submission stays as a version with its own status) → toast "Documents uploaded". Rules in `logic.ts` (`uploadProblem`, `uploadReady`, `applyUpload`).

## Domain model (important)
- A **document type is a drawer on a shelf**; every submitted document is a **version** stored in it, including the latest. Expanding a row lists all versions, newest first, the newest labelled **Latest**.
- A document type name is clickable **only when there is a submitted document to review** (Pending Review, Rejected, Verified). Not Requested, Submission Pending and Submission Delayed show the name as plain black text: no hover, no click. Previous / Next skip those.
- Re-requesting a document keeps the old submission as a version.
- **Every version keeps its own status** (upload or re-request): a submission that was never reviewed stays **Pending Review** as an older version and waits in the review queue like the rest (logic.ts `reviewQueue`). Review Document shows and decides any version; Previous / Next and "after a decision, next waiting" include those versions. The party's document status and the Review Document checklist step count them too. The account manager's own uploads are Pending Review as well (they still get reviewed).
- **Every party has its own document requirements** (entity, each corporate shareholder, each individual). State is kept per party in `state.tsx`; the table, Request Information, Manage Document Types and Review always act on the party whose page is open. Individuals get Individual document types ("Personal Documents"); the entity and corporate shareholders get Corporate ones.
- Related parties live in `src/data/parties.ts` and are the same people everywhere (Cases table, Request Information contacts and shareholders).
- Cases table: when a party has no email yet, the **Email** cell shows the email-collection status (Sublib "[Status] Email collect": Submission Pending / Submission Delayed). There is no separate document status column. Corporate shareholders have a Row Expand Button that opens their own related parties in place.

## Lifecycle rules (from the designer)
All statuses are derived in `src/data/logic.ts` from the stored documents and case state; never store a derived status.
- **Documents**: Not Started → **Submission Pending** (request sent) → **Submission Delayed** (by itself once the request deadline has passed and nothing was submitted) → **Pending Review** (the client submitted, not reviewed yet) → **Verified** (the account manager accepts it) / **Rejected** (the account manager refuses it). A party's overall document status (logic.ts `docStatus`) is the most urgent of its documents: Delayed, Rejected, Pending, Pending Review, then Verified when all are verified.
- **eKYC** (individuals): Not Started → **Submission Pending** (link sent) → **In Progress** (the person opened the link and has not finished) → **Completed** (they finished and the provider, Didit, returned the result).
- **eKYC needs an email**: the link is sent by email, so a person without an email address can't be requested eKYC (`canRequestEkyc` in logic.ts: individual, has an email, eKYC not started). The UI prevents it up front: Request eKYC stays disabled with a tooltip until an eligible person is ticked, and Send eKYC link is disabled on their page.
- **KYC Status**: individuals follow their eKYC, but are **Completed only once eKYC and AML are both done** (eKYC done + AML still running shows In Progress). Corporate shareholders have no eKYC: Completed once all their documents are verified and AML is done (assumption, to confirm).
- **AML and risk**: AML screening is run by a third-party provider. It is **triggered when a Request Information is created** (the entity and the corporate shareholders in the request; a related party's own request screens that party). eKYC does not start it. The account manager can also start it any time with **Run AML Screening** in the Sanction screening card (Rerun once done). The provider returns the **risk score**; only then does the risk bar appear and **Risk Assessment** get ticked.
- **Completion checklist**: each step is ticked as soon as it is done, in any order. Review Document = all required documents reviewed and verified; KYC = eKYC completed (individuals) or all related parties' KYC completed (entity, corporate shareholders); AML Screening = provider returned results; Risk Assessment = risk score returned.
- **Request Information** from the entity also requests the documents of the ticked contacts (their documents not requested yet) and the documents chosen for each ticked corporate shareholder, in their own document tables.
- **Simulate menu** (prototype only, top strip): plays the client (submit documents, let a deadline pass, open / finish eKYC), Didit and the AML provider (return results early) for the open page. Only possible steps are enabled. Sample dates are relative to today so deadlines behave.

## Interaction rules from the designer's feedback
- Keep motion **subtle and calm**. No bouncing, scaling or flashing.
- Count tags ("3 selected") just change the number: no animation.
- List items: fade in 160ms when added; fade + collapse 160ms when removed. No slide, no highlight flash.
- Selecting/deselecting inside an open dropdown must **not** re-render or re-animate the dropdown; only the option state, the tag and the list change.
- Dropdowns: hover state on options; mouse and keyboard share one highlight; open with a 120ms fade; close ~300ms after the pointer leaves (fading out over those 300ms), only once the pointer has been inside; cancel if it comes back. Open upwards when there is no room below.
- The newest selection in Business Documents goes to the **bottom** of the list.
- Nested drawer on top of a drawer uses the **same width**.
- Review modal: the note under the header **stays in place and only changes colour and text**, and its height **hugs the text**. When switching documents only the document page fades (out 280ms, in 420ms); header, note and viewer frame stay. After Verify/Reject wait ~1.2s before switching.
- Toast = Notification component: 384px wide, padding 20/24, radius 8, 24px circle-check icon, 16/24 medium title with a close button, 14/22 description, bottom-left 24px.
- Vertical spacing between form fields is equal (20px); textarea counters sit inside the field, bottom-right, like the input counter.
- **Filters**: selecting every option of a filter dropdown resets it to the default (empty, placeholder shown, no "Clear filters"), the same as selecting nothing. Filter rules live in `src/data/logic.ts` (`pickFilter`, `matchDocFilters`, `matchCaseFilters`).
- Long text in table cells (emails) never spills into the next column: `ellipsis` plus a tooltip with the full text.
- **Match the Figma design and the Sublib components exactly**: read values with `get_design_context` (and the Sublib file for component variants such as the status tags), then compare screenshots side by side at 1440×900.
