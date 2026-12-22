# GLDN Ops Feature Guide

Generated from `docs/GUIDE_CATALOG.json` for GLDN Ops v3.12.70. Do not edit the generated Markdown or extension HTML directly.

GLDN Ops assists marketplace workflows. It does not replace eBay, Amazon, Poshmark, Walmart, EcomSniper, or the shared Tasks sheet.

> **Safety rule:** Final marketplace actions require explicit action-time approval. GLDN Ops must stop before eBay Continue, eBay Save, final listing Submit, purchase, or any equivalent irreversible action unless the operator approves that exact action.

## Evidence Labels

- **LIVE PASS:** Current signed-in evidence and exact readback prove the documented result.
- **LIVE PASS WITH BOUNDARY:** The documented result passed live, but a named external or manual boundary remains.
- **PENDING USER REVIEW:** Recorded evidence exists, but the user has not accepted the gate.
- **PARTIAL:** Only the stated portion is proven. Do not assume the entire workflow works.
- **IMPLEMENTED, UNPROVEN:** Code exists, but no valid current live proof exists.
- **IMPLEMENTED, LIVE REVIEW PENDING:** The implementation and deterministic data checks pass, but the current signed-in marketplace review still needs to be reached.

## Feature Index

- [Amazon and Trackerbot Order Links](#order-links) - **PARTIAL**
- [Orders left to place](#orders-left) - **PARTIAL**
- [Offer Review](#offer-review) - **PARTIAL**
- [Price +$0.10](#price-increase) - **PARTIAL**
- [Unread Customer Messages](#unread-customer-messages) - **PARTIAL**
- [Optional Extension Setup](#companion-setup) - **PARTIAL**
- [Removed Listing History](#removed-listing-history) - **PARTIAL**
- [Health & Installations](#ops-health) - **IMPLEMENTED, UNPROVEN**
- [First-Time Setup](#setup) - **PARTIAL**
- [Floating Panel](#panel) - **LIVE PASS**
- [Dashboard and Sync Queue](#dashboard) - **PARTIAL**
- [Local Update and Rollback](#deployment) - **PARTIAL**
- [Mark as Shipped](#mark-shipped) - **PARTIAL**
- [eBay Order Note and Profit](#ebay-note-profit) - **PARTIAL**
- [eBay Profit Audit](#ebay-monthly-profit) - **PARTIAL LIVE**
- [Order Placement Audit](#order-placement-audit) - **PARTIAL LIVE**
- [Seller Level and Tasks Metrics](#seller-metrics) - **LIVE PASS**
- [Confirm Listings Under Limit](#listing-limits) - **LIVE PASS**
- [Cancel Amazon Subscribe & Save](#amazon-subscribe-save) - **LIVE PASS**
- [eBay Sales Snapshot](#ebay-snapshot) - **LIVE PASS**
- [Store Category Configuration](#store-categories) - **LIVE PASS**
- [Move .99 Listings Into Sale](#move99) - **LIVE PASS WITH BOUNDARY**
- [Move Non-.99 Listings Out of Sale](#reverse99) - **IMPLEMENTED, UNPROVEN**
- [Find and End Variation Listings](#ebay-variations) - **IMPLEMENTED, LIVE REVIEW PENDING**
- [Existing Listings Policy Audit](#existing-listings-policy-audit) - **IMPLEMENTED, LIVE REVIEW PENDING**
- [Move Category Recovery](#move99-recovery) - **LIVE PASS**
- [EcomSniper Handoffs and Status](#ecomsniper-handoffs) - **LIVE PASS**
- [Listing Policy Check](#listing-preflight) - **IMPLEMENTED, LIVE REVIEW PENDING**
- [Product Hunter Active Listing Guard](#product-hunter-listing-guard) - **IMPLEMENTED, LIVE REVIEW PENDING**
- [Sniping Workflow](#sniping) - **PENDING USER REVIEW**
- [Poshmark Stats](#poshmark-stats) - **LIVE PASS**
- [Poshmark Sales and Profit](#poshmark-profit) - **PARTIAL**
- [Historical Poshmark Profit Backfill](#poshmark-profit-backfill) - **LIVE PASS**
- [Tasks Reminders and Auto-Completion](#tasks-automation) - **LIVE PASS**
- [Diagnostics, Backup, and Interface Settings](#diagnostics) - **PARTIAL**
- [Feature Tour, Themes, and Universal Access](#onboarding-interface) - **PARTIAL**
- [Walmart Order Helper](#walmart) - **IMPLEMENTED, UNPROVEN**

<a id="order-links"></a>
## Amazon and Trackerbot Order Links

**Matrix:** E-18

**Evidence status:** PARTIAL

**Purpose:** Find the exact supplier order in Trackerbot and request opening in the mapped Amazon Chrome profile on this same computer.

### Prerequisites

- Open the intended eBay order-details or return page.
- Sign into the intended Trackerbot account in the eBay Chrome profile.
- Run the latest GLDN Ops Setup once on this computer for helper v1.2.0; extension-only updates cannot add this helper capability.
- Know which Chrome profile belongs to each Amazon note label, such as TIFF.

### Exact Steps

1. Open an eBay order or return. Order links appears near the heading.
2. Choose Profiles, enter the Amazon note label and select its Chrome profile on this same computer. Add the Trackerbot supplier email when known, then Save mapping.
3. Choose Open Trackerbot to search its native Orders page by this exact eBay order ID and highlight matching rows.
4. Choose Find Amazon order. GLDN uses a cached exact link or reads Trackerbot's supplier order ID/email. Return pages recover the original saved note/SKU from the linked order.
5. The helper requests the canonical Amazon order-details page in the mapped profile. Verify that Amazon is signed into the expected account and that the order is correct.
6. If an exact supplier order is unavailable, GLDN may open a clearly labeled exact-ASIN purchase-history search in the mapped profile for manual review.

### Approval Stop

This workflow never uploads/converts tracking, sends messages, edits orders or notes, starts returns/refunds, cancels or purchases anything. Only read-only navigation and local mapping/link storage are performed.

### Expected Output

An exact Trackerbot search and a profile-targeted Amazon opening request, or a clearly labeled purchase-history search. An opening request is not verified Amazon sign-in or order-access proof.

### Failure Recovery

- If the helper endpoint is missing, use Latest computer helper setup once on this computer. Update & Reload alone updates only the extension.
- Mappings are local to this computer. Chrome display names, Google accounts and Amazon accounts are not assumed equivalent.
- Multiple supplier orders, conflicting saved order IDs, note/email disagreement, missing mapped profiles and changed eBay pages stop without guessing.
- Trackerbot demo pages are not accepted as purchase evidence. Sign-in/verification requires manual action in the opened tab.
- When no exact order ID is available, a single exact ASIN can open a manual history search. Multiple products remain manual review.
- Minimal links and mappings are stored in local app data, not the shared dashboard or replaceable install directory. Passwords and buyer addresses are not stored.
- Trackerbot may report lost access to supplier accounts; matching fields can be missing until that connection is restored separately.

### Evidence

Core/background tests cover exact IDs, note labels, SKU decoding, cached links, conflicts, source changes, helper failures and caller boundaries. Isolated desktop/mobile real-extension Chromium checks exercise mapping, native Trackerbot search/loading, return-note recovery and no marketplace writes. PowerShell mock-launch tests verify quoted same-computer profile arguments, canonical URLs and persistence after install-root replacement. The user's reported wine-tote example was manually matched in real signed-in Trackerbot, confirming supplier ID/email fields. The new extension's complete signed-in Amazon-profile route and formal video proof remain pending.


<a id="orders-left"></a>
## Orders left to place

**Matrix:** E-17

**Evidence status:** PARTIAL

**Purpose:** Read the first five Orders pages for note-free order totals and saved notes in Add Tracking, Check and Refunded. Canceled orders are excluded.

### Prerequisites

- Use the intended signed-in eBay Chrome profile.
- Update GLDN Ops, then refresh the native Orders tab.
- Choose the eBay status, search and period filters that should be included.

### Exact Steps

1. Open eBay Orders. The Orders left to place section appears automatically under the heading with the installed extension version.
2. Wait for First 5 pages read or a verified earlier end. GLDN starts at page one and reads up to five pages under current filters in inactive helper tabs, without moving the visible page.
3. Opening a background Orders reader shows the original counter's results. Use Return to Orders counter to reach the original tab; no second scan is launched for the same filters. If the filters no longer match, selecting that reader starts a fresh count for its own filters.
4. Read each weekday/date group. An order with any saved note is excluded from orders left, and canceled/cancelled orders are ignored. Several items in one order count once. Confirmed full refunds leave orders left and Add Tracking but remain visible under Refunded. Partial and pending refunds stay eligible for tracking.
5. Expand Add Tracking, Check or Refunded to see the saved My note beside each order. Lists keep their place during updates. Checking note means the lookup is in progress. GLDN retries unreadable notes once, even on refunded orders. Saved note (text unreadable) confirms a note exists. Note unavailable means the status could not be determined. No note indicates no saved note. Keyword results include noted orders but exclude cancellations, hidden text and unsaved drafts. Opening a review link makes no order changes.
6. Notes, dates or status hidden by the list are checked on the exact native order details. No note is created or edited.
7. Saving a note or changing visible cancellation status refreshes the count. Use Recount for changes elsewhere or a fresh first-five-page scan.
8. Stop leaves partial results. If eBay requires sign-in or verification, use Open reader, finish it manually, then Recount.

### Approval Stop

This counter never purchases, cancels, ships or changes orders and never edits or saves an order note. Only order navigation, pagination and the native More actions menu are read.

### Expected Output

A first-five-page total, oldest-first weekday/date groups such as Thursday, 10/15 50 orders left, and separate Add Tracking, Check and Refunded links with notes. Partial reads show provisional counts and unresolved evidence, never a verified empty backlog.

### Failure Recovery

- The scan includes the first five native pages under current filters, not later pages or orders outside the selected period/status. If fewer pages exist, the verified end completes the scan early.
- Any saved note is the placed marker, even if it is not a GLDN profit note. An unsaved draft is not a saved note.
- Keyword matching uses visible native order text, case-insensitive phrases/whole words and one count per order. Check does not match checkbox, checkout or checked. Keyword counts are separate from note-free orders-left totals.
- If a pagination link changes the filters, the reader keeps the original Orders URL and advances by the displayed result range instead. Recount if the filters or result total change during the scan. A lazy footer can be revealed once in the owned reader; the visible Orders page is never scrolled by that recovery.
- Switching tabs or moving the source or reader between windows in the same browser profile does not stop the saved run. Stable order rows can be read while other page resources load.
- If a detail reader returns to the Orders list, select that tab to start a fresh count. The original scan may need Recount. A remounted summary reconnects to its active read. Discarded readers reload once. If the browser freezes a reader, use Open reader to let it resume.
- Slow browser responses have a thirty-second allowance. A pending request is reused rather than repeatedly queued. Partial failures wait for an explicit Recount instead of automatically restarting.
- Missing note/status/date/keyword evidence, changed totals, repeated/skipped pages, unknown navigation or a background restart keeps the result partial. Older scans are recounted for the new scope.
- The weekday comes from the actual order date and year. Prior-year groups include the year explicitly.
- State stays in this Chrome profile and is not shared with the dashboard. Recount after account or filter changes.

### Evidence

Core/background tests cover first-five-page completion without a sixth-page read, keyword/deduplication/cancellation rules, safe review links, saved reader ownership, response reuse and incomplete evidence. Reader-view regressions cover mirrored/retained results, Return without duplicate scans, closed sources, restarts and forged/filter/incognito identity failures. Synthetic real-extension desktop/mobile Chromium checks read nine mixed orders over three pages, 235 over three pages and the first 1,000 of 1,501 orders over five pages, including visible reader mirrors and Return. Native numbered, icon, offset, conflicting-link and lazy-footer pagination are covered. Keyword tests exclude hidden/injected/draft text and include noted orders. Held-resource, eleven-second response, window move, remount, saved-note refresh and partial/no-retry-flood checks remain covered with zero marketplace submissions. Synthetic cases also cover saved notes beside the matching link, full versus partial or pending refunds, scrolling and keyboard focus during updates. Refund fixtures cover delayed note text, a separate row, lazy content, rechecking and unresolved text. Computer 6 was observed reading orders on v3.12.62; signed-in v3.12.70 five-page completion remains pending.


<a id="offer-review"></a>
## Offer Review

**Matrix:** E-16

**Evidence status:** PARTIAL

**Purpose:** See Amazon cost, estimated counteroffer profit and all-page buyer feedback directly on the native eBay offer page.

### Prerequisites

- Use the intended signed-in eBay Chrome profile.
- Open one native Offer Received page with a pending buyer offer.
- A valid sale price, quantity and Amazon cost are needed. Store/category can remain on the labeled preliminary defaults.

### Exact Steps

1. Open a pending native Offer Received page; Offer insights appears inline. GLDN icon > Daily > Offer Review returns to this section; Separate view is optional.
2. GLDN opens read-only background tabs in the same Chrome profile to resolve the listing SKU, read its exact Amazon item, and scan the buyer's Left for others feedback. Moving source or reader windows does not change saved ownership.
3. If SKU matching is unavailable, enter the exact SKU, ASIN, or Amazon item link and choose Read Amazon. An operator-supplied match is not independently verified against the listing. If no verifiable purchase price is available, enter Amazon one-time price manually.
4. Wait for Complete or All pages read. Blank or unreadable ratings are reported separately and do not stop pagination. Percentages use only readable ratings. A difference between eBay's header and the displayed rows is shown separately. Partial means coverage is unfinished; Scan all feedback pages restarts from the beginning.
5. A preliminary estimate uses Premium Store and most-category defaults plus the exact-ASIN Prime buying-option price when available, per the configured membership assumption. Review the price basis and any Join Prime warning. Select actual Store/category and advertising rate to refine it. Expand Fee and cost settings for tax, shipping, other costs and fee assumptions. In Separate view, open Fee assumptions.
6. Adjust Your counteroffer to compare estimated profit and margin. Copy amount and use eBay's unchanged native controls to submit manually.

### Approval Stop

GLDN never accepts, declines, counters, blocks a buyer, purchases an item, or changes a listing. Final marketplace submission is manual.

### Expected Output

An inline offer-specific review with timestamped Amazon price and stock without delivery promotions, expandable fee settings, estimated profit, and positive/neutral/negative counts and percentages plus comments. All-page coverage and header-total reconciliation are labeled separately.

### Failure Recovery

- Sign-in or verification requires operator action in the relevant reader tab.
- Saved source/token/reader IDs define ownership, not transient opener or window metadata. Wrong tokens, unrelated tabs and normal/incognito crossings remain rejected.
- Pause stops readers and preserves captured results; restart a partial feedback scan to verify full coverage.
- Different buyers, changed offers/titles/quantities, Amazon variation changes, skipped feedback pages and duplicate feedback IDs stop the relevant reader.
- Amazon Prime and regular buying options are read separately; prices from other sizes, unit/list labels, subscriptions, used offers and recommendations are excluded. Conflicts inside the chosen option or unavailable prices require manual entry. Prime membership is configured, not independently verified; a Join Prime prompt stays visible as a warning and never triggers enrollment.
- An explicit manual cost survives a failed refresh only for the same offer/ASIN and is labeled Manual Amazon price. Failed automatic prices and mismatched items still clear.
- Fee presets cover named common category groups; exceptions require a confirmed custom rate and per-order fee. Blank plan/category use labeled Premium Store and most-category defaults; invalid values never silently fall back. Rates older than 45 days warn to check the official source.
- Saved reviews expire after fifteen minutes and restored Amazon prices are labeled with their original capture time.

### Evidence

Core/source-scope tests and 26 real-DOM price cases cover configured Prime/regular options, duplicate primary price IDs, the reported clock/other-size layout, membership warnings, saved reader ownership, exact ASIN/profile boundaries and Premium fee defaults. Desktop/mobile inline fixtures move source and reader windows, reuse the same reader IDs, calculate preliminary profit, preserve manual costs after a failed same-item refresh, reject mismatched manual costs and read 227 ratings against a 235-entry header. Separate fixtures cover 205 ratings. All are synthetic and submit nothing. The affected M0 offer is not exposed by the connected browser; signed-in validation and formal video proof remain pending.


<a id="price-increase"></a>
## Price +$0.10

**Matrix:** E-15

**Evidence status:** PARTIAL

**Purpose:** Prepare a ten-cent increase on one exact fixed-price eBay listing.

### Prerequisites

- Use the intended signed-in eBay Chrome profile.
- Open Order Details, the exact listing, or its native Revise editor.
- Finish or pause other marketplace workflows and clear Stop.

### Exact Steps

1. Choose Price +$0.10 from Daily or the floating eBay panel.
2. If an order contains multiple item links, choose the intended listing.
3. GLDN follows the native Revise route and reads the current Item price.
4. Check the displayed old and new price; only Item price is prepared.
5. Review the native listing and click eBay Revise it yourself.

### Approval Stop

GLDN never clicks Revise it, Save, Preview, Continue or final Submit. Final revision remains manual.

### Expected Output

One prepared Item price exactly ten cents above the initial current price, with the old and new amounts visible.

### Failure Recovery

- Repeated clicks resume the same prepared amount rather than increasing again.
- A reload does not automatically reapply an already-prepared edit; review the native current value.
- Close helper clears its pending session, not the edited native price.
- Auctions, active variations, ambiguous fields, changed prices and unverifiable redirects require manual review.

### Evidence

The user's read-only AnyDesk demonstration showed 27.29 after 27.19. Current signed-in native Revise link, title, fixed-price control, disabled variations notice and Item price field were inspected without modification. Deterministic tests and synthetic browser checks support the implementation; a full live helper run and final revision are not claimed.


<a id="unread-customer-messages"></a>
## Unread Customer Messages

**Matrix:** E-14

**Evidence status:** PARTIAL

**Purpose:** Collect unread customer conversations and open all pending messages while retaining local Ignore/Restore preferences.

### Prerequisites

- Use the intended signed-in eBay Chrome profile.
- Update GLDN Ops and refresh open marketplace tabs.

### Exact Steps

1. Open the GLDN icon > Daily > Unread Customer Messages, or use the floating eBay panel button.
2. Choose Scan Unread Messages. GLDN selects eBay Unread from members and reads pages or automatically loaded rows.
3. Wait for Complete; an interrupted or unrecognized inbox remains Partial with Resume available.
4. Choose Ignore on conversations you intentionally set aside, or select rows and Ignore Selected.
5. Choose Open All Pending to open each remaining conversation in a separate eBay tab, or Open Selected for a subset.
6. Use Ignored > Restore to return a saved conversation. Scan again to refresh native unread status.

### Approval Stop

Opening conversations is user-initiated and can mark them read on eBay. No sending, deletion, archiving or replies are performed.

### Expected Output

An account-specific saved unread snapshot with pending, ignored and opened counts, and exact customer conversation tabs.

### Failure Recovery

- Ignore is stored only in this Chrome profile, separately for each eBay account.
- A changed preview returns an ignored thread to pending; an identical preview without a native latest-message ID cannot prove a new message.
- Complete requires a verified last page or settled scroll end, plus native unread-count reconciliation where available. Missing pagination stays Partial. Inbox batches include scrolling loads, not just numbered pages.
- Older Complete labels need a fresh full scan; saved messages and ignores remain unchanged.
- Finish sign-in or verification in the worker inbox, then Resume. A changed account or conversation stops opening.

### Evidence

Historical Profile 2 inbox layout and native conversation IDs were inspected. v3.12.55 core/reader/controller tests and desktop/mobile real-DOM synthetic browser checks cover 75 messages across three native pages, 125-row virtual/lazy lists, later-page exact opening, Ignore preservation, unknown layouts and genuine empty folders. The current reported account's signed-in completion is not claimed.


<a id="companion-setup"></a>
## Optional Extension Setup

**Matrix:** F-02

**Evidence status:** PARTIAL

**Purpose:** Open optional eComSniper download and Trackerbot installation/sign-in controls.

### Prerequisites

- Use the Chrome profile where the companion extension belongs.

### Exact Steps

1. Click the GLDN Ops Chrome icon > Settings > Optional Extension Setup.
2. Choose Download latest eComSniper, allow optional downloads, and sign in if needed.
3. Wait for Chrome-confirmed download completion and use Show downloaded file. Extract the ZIP and use Chrome Load unpacked manually.
4. For Trackerbot, choose Open Trackerbot in Chrome Web Store and approve Add to Chrome there.
5. Use Open Trackerbot sign-in for its website, then finish any separate extension login in Trackerbot.
6. Skip for now opens the feature tour without starting either provider.

### Approval Stop

Chrome installation approval, verification, and separate extension login remain manual. No marketplace action is authorized.

### Expected Output

A confirmed versioned eComSniper download or an opened official Trackerbot page; opening a page is not installation or sign-in proof.

### Failure Recovery

- A blocked or interrupted download stays unconfirmed. Check the provider tab and Chrome before retrying.
- Passwords are not bundled or persisted by GLDN.
- The setup button remains available after skipping or updating.

### Evidence

Provider pages were inspected during local development. Executable regression and synthetic UI tests cover behavior; a completed signed-in download and Trackerbot installation are not claimed.


<a id="removed-listing-history"></a>
## Removed Listing History

**Matrix:** C-13

**Evidence status:** PARTIAL

**Purpose:** Learn from eBay's previous listing violations and share product-level prevention history across GLDN profiles.

### Prerequisites

- Use the intended signed-in eBay Chrome profile.
- Update GLDN Ops and connect every profile to the same dashboard.

### Exact Steps

1. Open Removed Listing History in the popup.
2. Choose Scan This eBay Account. GLDN reads Inactive > View Listings and available case explanations.
3. Wait for Shared history verified; Pause and Resume retain completed reads.
4. Repeat on each eBay account. The combined history is checked before copying Ready links.
5. Open Existing Listings and choose Refresh Policy Checks to apply the shared incidents to a saved audit.

### Approval Stop

Read-only on eBay. This workflow never relists, appeals, revises or ends a listing.

### Expected Output

Private shared Policy Incidents history with account, SKU/ASIN, product, exact notice and source links. Exact ASINs block; related wording needs review, not a declaration of illegality.

### Failure Recovery

- Use Sync Shared History after restoring the dashboard connection.
- A failed shared save stays local/queued and is not described as globally updated.
- An unavailable case retains its original row notice and a visible explanation-reading error.

### Evidence

60 live incidents (56 ASINs) saved and read back from the deployed private dashboard; three case details read. Synthetic multi-page scanner and desktop/mobile UI checks pass. Full deployed multi-account validation remains pending.


<a id="ops-health"></a>
## Health & Installations

**Matrix:** F-02, F-11

**Evidence status:** IMPLEMENTED, UNPROVEN

**Purpose:** Read workflow progress, review owners, installation files, and control pairing.

### Prerequisites

- Open the intended Chrome profile.
- The latest Windows helper is needed for inventory and pairing.

### Exact Steps

1. Open Health & Installations from the popup.
2. Check identity and running version.
3. Refresh Status reads installed files and the public release.
4. Open Results to review, pause, or resume a saved workflow.
5. For background control, choose Pair This Profile, approve its code locally for the exact profile directory, then Check Pairing Approval.

### Approval Stop

Pairing requires explicit local approval. No marketplace or spreadsheet action is approved here.

### Expected Output

Profile-specific diagnostics. Other profiles' disk versions are not live runtime verification.

### Failure Recovery

- Upgrade the one-time Windows helper if inventory or pairing is unavailable.
- Stale-progress warnings do not reset work.
- Queued sheet records are not confirmed saved.

### Evidence

Deterministic lifecycle, status mapping, and pairing isolation checks. Signed-in deployment remains pending.


<a id="setup"></a>
## First-Time Setup

**Matrix:** F-02, F-05, F-06, F-08, F-12

**Evidence status:** PARTIAL

**Purpose:** Configure one Chrome profile without guessing its marketplace identity.

### Prerequisites

- GLDN Ops is installed in the intended Chrome profile.
- The operator knows the Tasks-sheet computer label.

### Exact Steps

1. Open the popup and choose only the computer label.
2. Confirm the derived marketplace account, then click Save Computer.
3. The included shared dashboard connection loads automatically. Existing saved connections are kept.
4. Open Status and use Test Connection to verify server access; configured settings alone are not a successful connection.
5. Use Optional Extension Setup for eComSniper downloads and Trackerbot store/sign-in.
6. Run Feature Health Check and copy Settings Backup before a profile move.

### Approval Stop

None. Setup must not start a marketplace workflow.

### Expected Output

Saved computer/account mapping, dashboard connection, health report, and settings backup.

### Failure Recovery

- If the account is wrong, correct the computer label instead of editing the derived account.
- Update & Reload restores a missing bundled default. Connect Dashboard remains available for an intentional override.
- Google Access denied requires checking the dashboard deployment; re-entering the same key does not prove access.
- Keep queued records until the dashboard confirms their receipt.

### Evidence

v3.12.47 regression checks cover fresh-profile seeding, private/saved connection precedence and packaging. The existing endpoint returned Google HTTP 403 during release testing; live dashboard access remains unresolved.


<a id="panel"></a>
## Floating Panel

**Matrix:** U-01

**Evidence status:** LIVE PASS

**Purpose:** Use the compact everyday controls without blocking marketplace pages.

### Prerequisites

- A supported eBay, Amazon, Poshmark, or Walmart page is open.

### Exact Steps

1. On an eBay Order Details page, use the always-available panel for Prepare Order Note and daily actions.
2. On eBay Listings pages, start a workflow or press Ctrl+Shift+G before expecting the panel; it stays hidden otherwise.
3. Use Side to dock the panel to the right edge.
4. Use the minus control to minimize it.
5. Drag the resize handle while expanded.
6. Open the three-dot settings menu to change theme, transparency, or reset layout.
7. Use Stop Task for a safe checkpoint and Reset only for abandoned state.
8. Use Reload Ext after local files are updated.

### Approval Stop

Panel layout actions require no marketplace approval.

### Expected Output

A saved per-profile panel mode, size, position, theme, and transparency.

### Failure Recovery

- Use Reset panel layout if the panel is off-screen or awkwardly sized.
- Use Reload Ext when page controls are stale after an update.
- If eBay navigates without a full reload, GLDN Ops re-evaluates whether the panel belongs on the new page.

### Evidence

Profile 2 proved Graphite at 75%, persisted resize, normal reload persistence, and right-edge docking. v3.11.46 adds contract coverage for always-visible eBay order details and workflow-gated Listings pages.


<a id="dashboard"></a>
## Dashboard and Sync Queue

**Matrix:** F-08, F-09

**Evidence status:** PARTIAL

**Purpose:** Open shared results and retry records that could not sync immediately.

### Prerequisites

- The computer identity is saved and Status shows the dashboard is connected.

### Exact Steps

1. Open Status in the popup.
2. Click Test Connection.
3. Click Open Dashboard to review saved results.
4. If the popup reports queued records, click Retry Queued Dashboard Records.
5. Confirm the sent and remaining counts.

### Approval Stop

None. Dashboard reads and sync retries do not authorize marketplace actions.

### Expected Output

A rendered dashboard plus idempotent sync receipts or a retained retry queue.

### Failure Recovery

- Never clear queued data to hide a failure.
- Copy the diagnostic report if retries remain.
- Retry only after confirming whether the original sync ID already succeeded.

### Evidence

Dashboard opening and the production queue timeout path are live-proven in Profile 2. One record queued, duplicate enqueue remained one, the same sync ID retried once through dashboard ping, and the final queue was zero. Drive proof: https://drive.google.com/file/d/1Hl_ro2zabXd7zJARXkijq7IT3W6AFW0y/view?usp=drivesdk


<a id="deployment"></a>
## Local Update and Rollback

**Matrix:** F-01, F-02, F-03, F-04, F-14

**Evidence status:** PARTIAL

**Purpose:** Update the unpacked local build while preserving settings and rollback data.

### Prerequisites

- The current extension folder is known.
- A settings backup has been copied.
- No marketplace confirmation dialog is active.

### Exact Steps

1. Run Update-GLDN-Ops.cmd from the project folder.
2. Wait for validation, snapshot creation, and matching-profile reload.
3. Refresh active marketplace tabs.
4. Confirm the panel and popup show the expected version.
5. Run Feature Health Check.
6. Use the local manager rollback only for a confirmed broken release.

### Approval Stop

A real rollback in an active signed-in profile requires explicit approval because it changes runtime files.

### Expected Output

Validated local files, preserved settings, a timestamped snapshot, and reloaded matching profiles.

### Failure Recovery

- Do not use Chrome policy or a Web Store path for this local build.
- If validation fails, keep the current working files and copy diagnostics.
- Real Profile 2 rollback remains intentionally untested.

### Evidence

Clean install/update fixtures pass. Another physical computer and a real Profile 2 rollback remain pending.


<a id="mark-shipped"></a>
## Mark as Shipped

**Matrix:** E-01

**Evidence status:** PARTIAL

**Purpose:** Select every awaiting order, pause before activating eBay, stop again at eBay's final confirmation, and sync only an exact completion count.

### Prerequisites

- The signed-in eBay Awaiting shipment page is open.
- The complete Results total is visible.

### Exact Steps

1. Click Mark as Shipped.
2. Wait while GLDN Ops verifies every visible row, the master checkbox, and the awaiting total.
3. Review GLDN's exact selected count and approve only the activation of eBay's Mark as shipped action.
4. Review eBay's own confirmation count.
5. Approve eBay's final confirmation button only when the selected count equals the intended awaiting total.
6. After approval, wait for eBay success and zero remaining results.
7. Confirm the dashboard and matching Tasks checkbox update.

### Approval Stop

STOP before activating eBay and STOP again at eBay's final confirmation. Each action requires explicit approval for the exact count shown.

### Expected Output

Exact awaiting, selected, shipped, remaining, status, dashboard history, and Tasks completion.

### Failure Recovery

- If eBay omits a confirmation number, GLDN Ops may reuse only the exact pre-confirm count.
- Any count mismatch stops safely.
- The first approved eBay Mark as shipped activation uses one trusted, hit-tested Chrome press/release; it never retries or clicks a second target.
- The Profile 2 local control may activate an already-open GLDN review only with the exact live-count token. A separate APPROVE EBAY CONTINUE N token is required for one trusted press/release on eBay's exact reviewed final button.
- A stale, duplicate, wrong-tab, wrong-page, changed-count, changed-label, ambiguous target, or failed hit-test request stops without another click.
- Updating to a new extension version clears an unfinished Mark as Shipped run from the older extension context.
- Copy diagnostics before Reset if the confirmation remains stale.

### Evidence

Profile 2 previously completed 3 of 3 orders and read back zero remaining plus exact dashboard and Tasks rows. Computer 2 / FANCYFI on v3.11.33 verified 4 of 4 selections but exposed that the synthetic first activation did not open eBay's confirmation. v3.11.34 replaces that activation with one trusted exact-count, exact-tab, exact-page, hit-tested press/release and passes the complete 309-test JavaScript suite. A signed-in Computer 2 completion and dashboard/Tasks readback remain required.


<a id="ebay-note-profit"></a>
## eBay Order Note and Profit

**Matrix:** E-04, E-05

**Evidence status:** PARTIAL

**Purpose:** Draft an eBay note visibly on Order Details, or use the separate exact-order workflow for verified profit.

### Prerequisites

- Open the matching eBay Order Details page.
- For automatic profit, use the exact Amazon order-details card and a matching EcomSniper Custom label SKU; checkout information is only a draft.

### Exact Steps

1. On Amazon, click Review & Copy Amazon Info. Selected Arriving by/on dates populate ETA, including dates loaded after the review opens; manual ETA edits are preserved.
2. Verify total, ETA and profile, then click Copy Amazon Info. For verified profit, also verify order ID, exact ASIN and item-cost evidence on Amazon order details.
3. For a manual draft, use the GLDN Order Note box under the eBay Order details heading, even when the side panel is collapsed. Click Use copied Amazon info or paste the copied information into Editable note.
4. Edit the note as needed, check the buyer, address and item against Amazon, tick the confirmation, then click Fill eBay note.
5. Review the native eBay textarea and click Save only when correct. The draft path does not sync profit.
6. For verified profit instead, use Prepare Order Note in the GLDN panel, confirm the exact ASIN match, and click Fill Add Note Box or Fill Edit Note Box.
7. Review and manually save the verified note, then confirm one dashboard profit row.

### Approval Stop

STOP at eBay Save. Saving the note requires explicit action-time approval.

### Expected Output

An editable note draft with manual eBay Save and no profit sync, or a separately verified saved note plus one upserted profit row.

### Failure Recovery

- Known mismatched ASINs or copied information older than one day cannot be imported into a draft. Manually review missing ASINs against the buyer, address and item.
- Across Chrome profiles, paste Copy Amazon Info into Editable note; profile-local saved handoffs are not shared.
- Changing the eBay order clears the draft and its review checkbox.
- Checkout, product-page, stale, wrong-order, or mismatched-ASIN evidence remains ineligible for verified profit.
- If no verified handoff is ready, use Prepare Order Note's recovery window to review the exact Amazon order.
- eBay Save remains manual; the draft path never syncs profit.
- An already matching verified saved note may refresh the same profit row without another Save.

### Evidence

Historical Profile 2 proof covers exact-order note and profit sync. Current read-only M0/M8 diagnosis found dozens of unrelated IDs for one item. v3.12.51 scopes shipment IDs, isolates checkout/tab caches, rechecks Copy, normalizes duplicates and preserves true mismatch blocking. Focused and synthetic desktop/mobile checks pass with zero native Save or profit sync. Refresh both tabs after updating and copy again; old polluted handoffs are not repaired. Refreshed signed-in post-fix validation remains pending.


<a id="ebay-monthly-profit"></a>
## eBay Profit Audit

**Matrix:** E-14

**Evidence status:** PARTIAL LIVE

**Purpose:** Read one eBay order month or all available history, calculate Saved-note profit from the note alone, and separately calculate Independent Amazon profit from visible eBay earnings plus exact Amazon order-item costs.

### Prerequisites

- Use the Chrome profile already signed into the intended eBay account for order collection.
- The saved computer identity must map to that eBay account.
- Set one permanent Amazon profile name in Setup in every Chrome profile used for cost reconciliation.
- Orders count as saved-note exact only when their existing eBay note follows earnings - Amazon cost - Amazon profile - ETA, or an ambiguous amount has been explicitly confirmed inside GLDN Ops.

### Exact Steps

1. Open Workflows in the eBay Chrome profile and click Open eBay Profit Audit.
2. Choose One month for a smaller audit or All available history for the full available eBay history range.
3. For One month, choose the calendar month and click Read Month. For all history, click Read All History.
4. Let the one inactive signed-in eBay worker index the selected range and open each exact order detail.
5. Read Saved-note profit separately: saved-note earnings minus saved-note Amazon cost.
6. Use the coverage count to see how many reviewed orders are included. Pending means no confirmed saved-note profit exists; a dollar result with incomplete coverage is a partial total.
7. Review Independent Amazon profit separately after sync: visible eBay earnings minus an exact matched Amazon order-item cost.
8. Allow GLDN Ops to normalize harmless money formatting mistakes. When it flags an ambiguous character, likely missing decimal, or earnings mismatch, edit the suggested values and click Confirm note amounts.
9. Keep missing notes, unconfirmed ambiguous amounts, missing earnings, and date mismatches outside confirmed saved-note totals.
10. Type the displayed APPROVE SYNC EBAY YYYY-MM N token for a month or APPROVE SYNC EBAY ALL N for all history only after reviewing the exact unsynced row count.
11. Confirm dashboard delivery or a retained retry queue, then read back the computer profit sheet.
12. In an Amazon Chrome profile, verify its permanent Amazon profile name in Setup and click Resolve eBay Amazon Costs for the corresponding unresolved rows.
13. Review the exact supplier profile, exact matches, misses, and live pending count. Click Save Cost Resolution Results once; GLDN Ops binds that explicit action to the unchanged live count.
14. Wait for the visible Results Saved or Results Queued Safely receipt before leaving the page.
15. Move to each other signed-in Amazon Chrome profile and repeat. Rows already attempted by that named profile are excluded; unresolved rows remain open without becoming zero.
16. Compare Saved-note profit and Independent Amazon profit in the shared reconciliation sheet. Missing SKU and substituted-item cases remain manual review.

### Approval Stop

STOP at both reviews. The eBay write requires APPROVE SYNC EBAY YYYY-MM N for a month or APPROVE SYNC EBAY ALL N for all history. Each independent Amazon-profile result requires APPROVE RESOLVE EBAY COSTS N. Neither approval changes an eBay order, listing, or Amazon order.

### Expected Output

A resumable selected-range checkpoint; visibly covered Saved-note earnings, cost, and profit; separate Independent Amazon earnings, cost, and profit; discrepancy status; attempted supplier profiles; and a durable unresolved queue.

### Failure Recovery

- A deliberate Pause closes only the worker tab and preserves the exact checkpoint.
- A page-verification failure leaves the exact failed eBay tab open and changes the run to Paused with the real reason.
- Resume reuses a preserved failed worker or recreates one inactive worker when the old tab no longer exists.
- The final eBay page remains open at review and closes only after the selected range is fully synced or explicitly reset.
- An extension update pauses an in-progress run instead of mixing versions.
- Never guess a missing Amazon cost or substitute a current product price.
- Deterministic note formatting cleanup may be automatic, but uncertain dollar values require editable operator confirmation before entering confirmed totals.
- Confirming note amounts changes only GLDN Ops internal evidence and never edits the saved eBay note.
- Do not rename an Amazon profile after it has recorded attempts; use the same permanent label on that Chrome profile.
- The eBay Profit Audit page can correctly say No saved run in an Amazon-only Chrome profile; the eBay checkpoint remains local to the eBay Chrome profile and Amazon reconciliation receipts are written to the shared sheet.
- Copy diagnostics if eBay or Amazon changes its order-row, period control, Custom date range, or order-detail layout.

### Evidence

The signed-in July 2026 eBay month and approved Amazon-profile reconciliations remain historical live evidence. v3.12.24 adds deterministic all-history range, year-rollover, per-order month preservation, clear coverage, Pending-state, and partial-profit contracts. A signed-in all-history live run remains pending.


<a id="order-placement-audit"></a>
## Order Placement Audit

**Matrix:** E-13

**Evidence status:** PARTIAL LIVE

**Purpose:** Compare unit-level eBay demand with exact ASIN purchases found across every signed-in Amazon Chrome profile, then flag duplicate, extra, canceled-order, and missing purchases without changing either marketplace.

### Prerequisites

- Finish the Monthly eBay Profit read for the same computer, eBay account, and month so exact order numbers, dates, ASINs, quantities, statuses, and ship-to evidence are available.
- Set one permanent Amazon profile name in Setup in every Chrome profile used to place orders.
- List every expected Amazon profile name on the audit page so cross-profile completion can be proven.
- The shared dashboard connection must work in every participating Chrome profile.

### Exact Steps

1. Open Order Placement Audit from the eBay Chrome profile.
2. Choose the computer and eBay order month, enter every Amazon profile expected on that computer, and click Build From Completed eBay Month.
3. Review the exact eBay unit count. Rebuilding this demand deliberately clears prior Amazon scans for that computer, account, and month.
4. Open GLDN Ops in the first signed-in Amazon Chrome profile, open Order Placement Audit, choose the same computer and month, and click Scan This Signed-In Amazon Profile.
5. Let the one inactive Amazon worker index order history and read only matching exact-ASIN order details.
6. Wait until that profile shows review/completed and appears as scanned in Profile coverage.
7. Repeat the same scan from every other signed-in Amazon Chrome profile used on that computer. The shared audit deduplicates an Amazon order that is visible in more than one Chrome profile.
8. Review Duplicate, same recipient first; then Possible extra purchase, Purchased after cancel, and Missing Amazon purchase.
9. Use the exact eBay and Amazon links to verify any flagged unit, and download the CSV for a retained audit copy.

### Approval Stop

None. This workflow is read-only. It never cancels, refunds, marks shipped, purchases, edits, or deletes an eBay or Amazon order. Any corrective marketplace action must be handled separately with its own exact approval.

### Expected Output

A shared computer/account/month audit with expected eBay units, Amazon purchase units, scanned-profile coverage, exact same-recipient duplicates, possible different-recipient extras, canceled-order purchases, unmatched demand, source links, and CSV export.

### Failure Recovery

- Google Access Denied can mean the dashboard owner must renew the existing Google authorization; entering the same setup key does not fix it.
- Build is available only for a completed read matching the selected computer, account and month. Open Monthly eBay Profit in the eBay Chrome profile if it is missing.
- An Amazon-only profile does not need its own eBay read. Use Refresh Results after the eBay profile builds the shared demand.
- Incomplete or mismatched demand blocks scanning; rebuild it from the exact completed eBay read.
- Pause stops at the next Amazon page checkpoint; Resume continues the saved profile scan.
- If the inactive worker closes or a page cannot be verified, the checkpoint remains resumable in that same signed-in Chrome profile.
- Reset This Profile Scan clears only that Chrome profile's local checkpoint; completed shared results from other profiles remain saved.
- Save Profile List updates the expected-profile checklist without erasing completed scans.
- Do not call a different-recipient purchase an exact duplicate unless total Amazon units exceed total eBay demand for the ASIN.
- A canceled eBay order with no Amazon purchase is clean; a matched purchase for a canceled or refunded order is flagged.
- Missing Amazon purchase remains open until all expected Amazon profiles have been scanned.

### Evidence

Deterministic unit-allocation tests cover exact matches, same-recipient duplicates, different-recipient extras, two legitimate customers sharing one ASIN, quantities, canceled orders, active-before-canceled allocation, missing purchases, and cross-profile deduplication. Signed-in Profile 2 seeded 101 July 2026 eBay units, preserved all 101 through an extension reload, and scanned 10 Amazon order-history pages for profile F9132 across 83 exact ASIN targets. That profile returned zero matching purchases; one exact target ASIN was also visibly searched in the signed-in Amazon account and returned no result. The remaining Amazon profiles have not been scanned, so the complete cross-profile audit is not LIVE PASS.


<a id="seller-metrics"></a>
## Seller Level and Tasks Metrics

**Matrix:** E-02, T-01, T-02, T-03

**Evidence status:** LIVE PASS

**Purpose:** Read four seller metrics, review them, and update the correct Tasks computer column and warnings.

### Prerequisites

- The signed-in eBay seller performance page is open.
- The correct computer identity is saved.

### Exact Steps

1. Click Scan Seller Level.
2. Review transaction defects, late shipment, tracking, unresolved cases, seller level, and evaluation date.
3. Click Save Seller Level Check.
4. Confirm all four metrics receive timestamp notes in the correct Tasks computer column.
5. Confirm the parent performance checkbox updates only after all four metrics save.
6. Review CHECK warnings and threshold colors.

### Approval Stop

Saving reviewed metrics needs operator confirmation in the review window but performs no marketplace write.

### Expected Output

Dashboard current/history rows, Tasks metric values and notes, parent checkbox, and CHECK warnings.

### Failure Recovery

- Missing values remain Not detected and must not become zero.
- Poshmark-only columns stay grey and empty.
- Copy diagnostics if the review values do not match eBay.

### Evidence

Exact Profile 2 values, dashboard rows, Tasks H14:H18, grey Poshmark-only cells, and threshold boundaries are live-proven.


<a id="listing-limits"></a>
## Confirm Listings Under Limit

**Matrix:** E-03

**Evidence status:** LIVE PASS

**Purpose:** Evaluate Store insertion allowance, seller quantity, and seller dollar limits independently, preserving near-limit warnings without confusing them with a reached hard cap.

### Prerequisites

- Seller Hub Overview is fully loaded.
- The Store plan and monthly dollar limit are saved.

### Exact Steps

1. Click Confirm Listings Under Limit.
2. Review active listings and available quantity as inventory information only.
3. Review Store allowance used/left.
4. Review seller quantity used/limit.
5. Review seller dollar used/limit.
6. Click Confirm Listings This Month only when all detected values match eBay.

### Approval Stop

The review confirmation is required; it does not change listings.

### Expected Output

Monthly confirmation, dashboard history, and the matching Tasks completion row.

### Failure Recovery

- Never treat active listings as the Store insertion allowance.
- A 95% warning may remain visible while Under limit is still YES.
- Missing Store allowance or seller-dollar data cannot check the task.
- Reopen Seller Hub Overview if a card is incomplete.

### Evidence

Production dashboard @38 separates near-limit warnings from hard-cap completion. The focused v3.11.29 contract passes 7/7 and the complete release gate passes 269/269. Signed-in Profile 2 retained the 98.79% warning while Tasks H20 checked with Under limit: YES; Sync Receipts row 84 confirms taskChecked true.


<a id="amazon-subscribe-save"></a>
## Cancel Amazon Subscribe & Save

**Matrix:** A-01

**Evidence status:** LIVE PASS

**Purpose:** Scan only real active subscriptions for the current signed-in Amazon Chrome profile, including additional carousel cards and distinct duplicate products; exclude recommendations, require exact-count approval, cancel the reviewed set one at a time, and prove zero remain.

### Prerequisites

- The intended Amazon account is signed in in this Chrome profile.
- The correct Tasks computer identity is saved.
- Repeat the workflow separately in every Chrome profile that uses a different Amazon account.

### Exact Steps

1. Open the popup and click Open Amazon Subscribe & Save.
2. Let GLDN Ops open Manage Your Subscriptions and settle the complete page.
3. On Amazon's newer layout, confirm All addresses is the selected scope; on the older layout, confirm the active-subscription total.
4. Review the exact list under Your Subscriptions. Additional carousel cards and separate subscriptions for the same product remain separate. Recommended for you, Subscribe now, Add new subscriptions, and Buy it again are excluded.
5. Type the exact count-bound token shown only when every reviewed item should be cancelled.
6. After approval, GLDN Ops opens each reviewed subscription, clicks Cancel subscription, verifies Amazon's Cancel your subscription? dialog, leaves the optional reason unchanged, and uses Cancel my subscription once.
7. Wait for Cancellation Confirmed after each item.
8. Let GLDN Ops return to the manager and run a final zero-active scan.
9. Confirm the current-profile proof in Amazon Subscribe Save History.
10. Repeat in every other signed-in Amazon Chrome profile. A current-profile proof does not check the ALL Amazon Accounts task.

### Approval Stop

STOP before any cancellation. The exact token APPROVE CANCEL SUBSCRIPTIONS N authorizes only the unchanged reviewed set of N subscriptions; no Amazon cancellation control is clicked before that token is accepted.

### Expected Output

Exact scanned and cancelled counts, per-profile scope, zero-active proof, local result, and one shared current-profile audit row. The all-accounts Tasks checkbox remains separate.

### Failure Recovery

- If Amazon shows sign-in, CAPTCHA, a different count, an unloaded card, or an unknown final result, GLDN Ops stops without retrying the irreversible click.
- Never treat Recommended for you or Subscribe now cards as subscriptions.
- A zero result in one Amazon profile does not prove another Chrome profile/account is clear and cannot check the ALL Amazon Accounts task.
- Copy diagnostics before Reset when a final cancellation result is uncertain.

### Evidence

The updated V2 tutorial was reviewed end to end. It confirms the exact Your Subscriptions > subscription details > Cancel subscription > Cancel your subscription? > Cancel my subscription > Cancellation Confirmed sequence, optional reason behavior, carousel cards, duplicate-looking subscriptions, recommendation exclusion, and separate Chrome-profile repetition. Signed-in Profile 2 has live-proven the zero-active current-profile path; a nonzero destructive run still requires a fresh exact-count approval.


<a id="ebay-snapshot"></a>
## eBay Sales Snapshot

**Matrix:** E-06

**Evidence status:** LIVE PASS

**Purpose:** Capture sales, traffic, advertising, and feedback with card-scoped values.

### Prerequisites

- Seller Hub Overview cards are visible.

### Exact Steps

1. Click Scan Sales Snapshot.
2. Review sales today, 7, 31, and 90 days plus change direction.
3. Review traffic impressions and page views.
4. Review advertising values that eBay actually displays.
5. Review positive, neutral, and negative feedback counts.
6. Click Save eBay Snapshot only when the review matches the page.

### Approval Stop

The review save needs confirmation but performs no marketplace write.

### Expected Output

Dashboard snapshot and history rows for the saved computer/account.

### Failure Recovery

- A missing card stays blank instead of borrowing a nearby number.
- Reload Seller Hub once if cards are incomplete.
- Do not invent ad cost when eBay does not display it.

### Evidence

Profile 2 source, review, dashboard, history, and receipt values are live-proven.


<a id="store-categories"></a>
## Store Category Configuration

**Matrix:** E-07

**Evidence status:** LIVE PASS

**Purpose:** Save exact source and destination Store categories per eBay account.

### Prerequisites

- The intended eBay account is signed in.
- Exact Store category names are known.

### Exact Steps

1. Open Store Categories from the eBay panel settings or popup Settings.
2. Confirm the displayed eBay account.
3. Enter exact source category names and one exact destination name.
4. Optionally enter numeric source IDs and backburner item IDs.
5. Click Save and Verify.
6. Copy a category/settings backup before moving computers or profiles.

### Approval Stop

Saving configuration changes extension settings only and must not launch a listing workflow.

### Expected Output

Validated, account-bound category names, IDs, and backburner IDs preserved across updates.

### Failure Recovery

- Duplicate, overlapping, malformed, or empty settings fail closed.
- Restore only a backup for the same account.
- Recheck exact category names after eBay renames a Store category.

### Evidence

Profile 2 FAK12 exact categories, IDs, backup, restore, and reload persistence are live-proven.


<a id="move99"></a>
## Move .99 Listings Into Sale

**Matrix:** E-08

**Evidence status:** LIVE PASS WITH BOUNDARY

**Purpose:** Scan exact item IDs, select only exact .99 listings, change only primary Store category, and pause before Submit.

### Prerequisites

- Exact source/destination categories are saved for the signed-in eBay account.
- The operator has reviewed any backburner exclusions.
- No other Move .99 run is active.

### Exact Steps

1. Open Workflows in the popup and click Open Move .99 Workflow.
2. Wait for the complete filtered Active Listings exact-ID scan.
3. Review total scanned, qualifying, omitted, and failed counts.
4. Apply only the verified exact-ID batches, each capped at 500.
5. Confirm eBay's native selected count matches the intended batch.
6. Confirm only Primary Store category changed to the exact destination.
7. Approve Submit only for the exact reviewed batch.
8. After the approved final eBay Submit, let the workflow stop while eBay propagates the category changes.
9. Start a later deliberate run for any saved remaining batches only after eBay has finished updating listings.

### Approval Stop

STOP before every eBay Submit. Each exact batch requires separate action-time approval.

### Expected Output

The exact submitted batch, propagation-pending status, saved remaining-batch count, and audit data. Tasks completion still requires a later exact zero-remaining and zero-failed proof.

### Failure Recovery

- Any incomplete scan, mixed price, selected-count mismatch, missing picker, or uncertain submit result stops safely without opening another tab or batch.
- A completed Submit is terminal for that run: GLDN Ops must not reopen Active Listings, rescan, or create another workspace while eBay propagates changes.
- If the review page disappears before a trusted Submit click, the run enters Approval Lost and requires manual reconciliation.
- Do not alter item specifics to force category failures through.
- Six known FAK12 failures remain backburnered and must not be resubmitted without new approval.

### Evidence

Profile 2 moved 2,564 successful exact .99 listings in earlier approved batches and isolated six persistent backburner failures. The v3.10.4 read-only retest scanned 232 listings over two pages, staged 5 exact matches, and held the same Submit (5) workspace through extension reload and repeated approval checks with no new tab; Submit remained untouched. Formal Drive video is pending.


<a id="reverse99"></a>
## Move Non-.99 Listings Out of Sale

**Matrix:** E-09

**Evidence status:** IMPLEMENTED, UNPROVEN

**Purpose:** Require the sale event to be off, then find valid non-.99 prices in the sale category and return them to the configured non-sale category.

### Prerequisites

- The sale and non-sale categories are configured for the signed-in account.
- The sale event is turned off before scanning displayed prices.
- Backburner exclusions are current.

### Exact Steps

1. Open Workflows and click Move Non-.99 Out of Sale.
2. Answer whether the sale event is active.
3. If Sale Event Is ON, stop and turn the sale event off; GLDN Ops must not start a scan.
4. Choose Sale Event Is OFF only after confirming it is off.
5. Review the complete sale-category scan summary.
6. Confirm every selected listing has a valid non-.99 price.
7. Confirm backburner items are excluded.
8. Verify only Primary Store category changes to the configured non-sale destination.
9. Approve the exact final Submit.
10. Let the workflow stop while eBay propagates the category changes.
11. Start a later deliberate run for any saved remainder only after eBay has finished updating listings.

### Approval Stop

STOP before every eBay Submit and approve only the exact reviewed count.

### Expected Output

The exact submitted batch, propagation-pending status, saved remaining-batch count, and audit data.

### Failure Recovery

- Sale Event Is ON, a closed prompt, or an unconfirmed answer blocks before workflow reservation, tab creation, or scanning.
- Missing or ambiguous prices are excluded.
- A completed Submit is terminal for that run and cannot automatically rescan or create another workspace.
- Any uncertain pre-submit state returns to read-only reconciliation.
- Do not use the reverse workflow on Poshmark.

### Evidence

v3.11.30 adds the fail-closed sale-event gate to the popup, internal starter, eBay panel, background launcher, and saved-state runner. Automated contracts prove only an explicit Sale Event Is OFF answer can start the reverse workflow. The live ON-path block is the required signed-in gate; the OFF-path scan must wait until the sale event is actually off.


<a id="ebay-variations"></a>
## Find and End Variation Listings

**Matrix:** E-11

**Evidence status:** IMPLEMENTED, LIVE REVIEW PENDING

**Purpose:** Scan every eBay Active Listings page automatically, use eBay's signed-in read-only End review to identify exact variation parents, and prepare durable approval-gated End batches.

### Prerequisites

- The intended eBay account is signed in in this Chrome profile.
- No other GLDN Ops workflow or variation review is active.
- Keep the Variation Listings extension page open while the account-wide scan runs.

### Exact Steps

1. Open Workflows and click Find / End Variation Listings.
2. Click Scan & Prepare Review; no report download or CSV import is required.
3. GLDN Ops opens one inactive signed-in eBay tab and verifies every 200-row Active Listings page by exact item number.
4. GLDN Ops checks exact IDs through eBay's read-only End review in batches of at most 200 and keeps only listings eBay identifies as true variation parents.
5. Review the searchable variation-parent table and download the audit CSV if a permanent copy is needed.
6. GLDN Ops automatically prepares the first exact batch of at most 200 parent listings and opens eBay's visible Bulk Edit review.
7. Inspect every visible eBay row and return to Variation Listings.
8. Type APPROVE END VARIATIONS N only after the exact batch count and rows are correct.
9. Wait for eBay's exact success and failure counts. Successful IDs become Ended, disappear from the remaining set, and the next review is prepared automatically.
10. Give a new exact approval for every remaining batch. After the final result, run Scan & Prepare Review again for a fresh zero-variation verification.

### Approval Stop

STOP before every eBay End action. The exact token APPROVE END VARIATIONS N must match the current verified batch and eBay's displayed count; preparing or viewing a review is never approval.

### Expected Output

An automated account-wide exact-ID scan, searchable variation-parent audit, exportable CSV, exact eBay review batches, durable completion ledger, exact approval receipts, and remaining count.

### Failure Recovery

- A missing page range, incomplete row count, duplicate item number, changing Active Listings total, browser check, or classification mismatch stops with no listing changes.
- Every active listing must be accounted for before any variation parent is accepted.
- No more than 200 parent listings can enter one End review.
- A missing or mismatched eBay count blocks approval.
- An unfinished exact review can be reopened from the Variation Listings page.
- GLDN Ops may prepare the next review after a proven successful result, but it never ends that batch without a new exact approval token.

### Evidence

The exact ending path is already live-proven in signed-in Profile 2 across 736 parents: eBay reported 200 already ended, then 200 of 200, 200 of 200, and 136 of 136 successful with zero failures. v3.11.48 replaces manual report generation and import with an automated complete-page scan, eBay-confirmed variation classification, and a Profile 2 launch path that stops at the same exact approval review. Current-version signed-in read-only review proof is required before release.


<a id="existing-listings-policy-audit"></a>
## Existing Listings Policy Audit

**Matrix:** E-12

**Evidence status:** IMPLEMENTED, LIVE REVIEW PENDING

**Purpose:** Scan existing listings and end selected flags in exact, approved batches.

### Prerequisites

- The intended eBay account is signed in in this Chrome profile and its computer identity is saved.
- No other GLDN Ops scan or marketplace review is active.
- The bundled reviewed Listing Preflight rule pack is present. Dashboard setup is optional for listing checks.

### Exact Steps

1. Open Workflows, Listings, then Scan Existing Listings.
2. Start or Resume a scan; Refresh Policy Checks reclassifies saved rows with current rules without rescanning.
3. If shared history is unavailable, the scan still uses built-in rules and saved incidents. The warning means newer incidents from other profiles may be missing, not that the scan is blocked.
4. Inspect matched reasons. Review is not a confirmed violation; ordinary brand names alone are not flags.
5. The default Block + Review view shows both types together. Rows per page defaults to All; choose 100, 250 or 500 for smaller pages. Select All Block + Review selects both across every page; the header checkbox selects the displayed result set.
6. Use individual checkboxes or Select Filtered Flags for a narrower selection. Already-ended, unconfirmed-batch and no-match items cannot enter a new End batch.
7. Review Selected on eBay opens up to 200 exact listings together. Inspect this batch before approval.
8. Either return to GLDN, type the exact displayed phrase and click End Exact Batch, OR use eBay's own End confirmation after reviewing the rows. Do not submit through both paths.
9. If you ended directly on eBay, use Check eBay Result in GLDN. No second End approval is needed to check results.
10. If some results remain unconfirmed, choose Set Aside Batch & Continue. Those exact items stay excluded while you select and review other Block or Review flags.
11. After verified success, ended counts update and remaining selection stays queued. Each next batch needs fresh approval.

### Approval Stop

No scan changes listings. Exact, one-use approval is required for each reviewed batch.

### Expected Output

Exact-ID audit, bulk selection, native batch review, verified ended counts, remaining selection and CSV.

### Failure Recovery

- Count changes produce coverage warnings, not automatic restarts.
- Refresh Policy Checks keeps scan dates and ended counts. Audits older than 48 hours require a fresh scan before ending.
- Check eBay Result reads exact normal eBay pages and saves each proven ended item. Hidden policy-violation rows are not counted as ended.
- Set-aside batches remain available under Check Saved Batch Result, including after a new scan. Checking one does not cancel another current review.
- Updates preserve native batch evidence, not old approval permission. When updating from v3.12.38, do not Reset or discard the stuck review first. If the extension blocks its own updater, run the existing GLDN Ops installer/update tool, then reload GLDN Ops using Chrome's extension management page and reopen the audit.
- Pesticides and aerosol spray cans stay excluded. Specific conditional risks stay Review. No-match is not a policy guarantee.

### Evidence

v3.12.41 unit and isolated Chrome checks cover All-row display, optional pagination, preserved selections, combined Block + Review display, mixed 200-plus-1 batches, and ended/unconfirmed exclusions. Existing native completion recovery is retained. No live End action performed.


<a id="move99-recovery"></a>
## Move Category Recovery

**Matrix:** E-10

**Evidence status:** LIVE PASS

**Purpose:** Recover from reloads, picker delays, lost approval pages, and per-item failures without guessing.

### Prerequisites

- A saved Move .99 checkpoint exists.
- The same signed-in eBay account and configured categories are active.

### Exact Steps

1. Reload the extension only when the current page is stable.
2. Use Run Move .99 or Apply to reclaim the verified checkpoint.
3. If the approval page or submission outcome is uncertain, keep the run stopped and manually reconcile the saved batch before starting another scan.
4. Review processed, failed, remaining, and recovery history.
5. Export audit data before Reset.
6. Use Retry Failed Only only with a new explicit approval.

### Approval Stop

Recovery never grants Submit approval. Retrying or submitting any remaining item requires a new action-time approval.

### Expected Output

Idempotent checkpoint, reconciliation result, processed/failed lists, and audit export.

### Failure Recovery

- Generic or non-numeric Store category tokens are rejected.
- Never shift the saved page after eBay omits a row.
- When outcome is unknown, do not auto-rescan, navigate, or open another workspace; reconcile first and then start a new operator-approved scan.

### Evidence

Profile 2 recovered a cancelled review into a complete read-only scan and exported exact Remaining / Retry rows with zero batches submitted.


<a id="ecomsniper-handoffs"></a>
## EcomSniper Handoffs and Status

**Matrix:** C-01, C-02, C-04

**Evidence status:** LIVE PASS

**Purpose:** Verify GLDN seller-extraction counts and handoff-tab state without claiming that GLDN runs or reads EcomSniper Bulk Poster.

### Prerequisites

- eBay and EcomSniper are signed in in the same Chrome profile.
- EcomSniper's visible Extract Sellers control is present on an eBay search-results page for seller extraction.

### Exact Steps

1. Open Workflows and review EcomSniper Handoffs.
2. Use Open EcomSniper Competitor Scanner or Filter Titles & Open Product Hunter only for the handoff you intend.
3. Click Refresh Status to read current GLDN-observable state.
4. Treat Extracting as seller extraction on eBay only; confirm the before total, after total, and reported new count reconcile.
5. Treat Handoff open or Handoff closed as tab-lifecycle information only.
6. Do not infer Bulk Poster progress, item counts, completion, or failure from the handoff monitor.
7. Use Stop GLDN Assist to request a safe stop of GLDN's seller-extraction queue; stop EcomSniper work from EcomSniper itself.

### Approval Stop

GLDN Ops cannot approve or click EcomSniper's private Scanner, Product Hunter, export, Bulk Poster, or listing controls. Any listing action requires explicit approval.

### Expected Output

Verified seller-count progression plus honest open, closed, stopped, or unknown handoff state.

### Failure Recovery

- Missing, stale, wrong-page, mismatched, or timed-out seller counts stop safely.
- An open or closed private EcomSniper tab never proves processing completion.
- Copy the full diagnostic report before Reset.
- No Windows local helper is required.

### Evidence

Profile 2 previously reconciled seller extraction from 892 to 1,607. Signed-in Profile 2 then live-proved the exact Competitor Scanner and Product Hunter routes, open-state readback, lifecycle-only scope, and Stop closing only the GLDN-opened Product Hunter tab. GLDN made no private-processing claim and performed zero marketplace actions.


<a id="listing-preflight"></a>
## Listing Policy Check

**Matrix:** C-05

**Evidence status:** IMPLEMENTED, LIVE REVIEW PENDING

**Purpose:** Paste product titles or Amazon links, read exact product text automatically, and keep known prohibited or restricted items out of Bulk Poster.

### Prerequisites

- Open Listing Policy Check from Workflows > Research.
- Be signed into Amazon in this Chrome profile when raw Amazon links need to be read.
- Dashboard setup is optional. Without shared history, built-in rules and saved incidents still apply; newer incidents from other profiles may be missing.

### Exact Steps

1. Open Listing Policy Check; no copied links are required for the page to open.
2. Paste one Amazon link, product title, ASIN with title, or CSV row per line.
3. Select Check Items. Raw Amazon links are read sequentially in one inactive Amazon tab and cached for safe resume.
4. If Amazon displays a CAPTCHA, complete it in the preserved worker tab and select Check Items again.
5. Review Needs review and Blocked rows. Pesticides and spray cans always Block; brand names alone do not stop products.
6. Copy Ready Links or Copy Ready & Open Bulk Poster. Review and Blocked rows are excluded.
7. Perform final human review of the exact generated listing before any listing action.

### Approval Stop

Listing Policy Check is read-only and never authorizes or submits an eBay listing.

### Expected Output

A simple Ready, Needs review, and Blocked table plus a copyable Ready-only Amazon-link list.

### Failure Recovery

- If the policy pack is empty, stale, invalid, or unavailable, every input stays in Needs review.
- If Amazon shows a robot or CAPTCHA page, solve it in the saved worker tab and resume.
- Completed product reads are cached for seven days so a paused or interrupted list can continue.
- A Ready result means no published item-policy keyword matched; it is not eBay approval.

### Evidence

The 2026-09-13.1 shared pack contains 622 rules: 618 official-policy decisions, 2 GLDN operator Blocks for pesticides and spray cans, and 2 Discord-backed Review warnings. Only IP was re-reviewed on September 13; the full policy-hub review date remains August 31. Text screening cannot verify product authenticity, image rights or licensing.


<a id="product-hunter-listing-guard"></a>
## Product Hunter Active Listing Guard

**Matrix:** C-06

**Evidence status:** IMPLEMENTED, LIVE REVIEW PENDING

**Purpose:** Build a verified read-only index of one eBay computer's complete Active Listings inventory and prevent Product Hunter from returning products that are already active.

### Prerequisites

- Load the separate GLDN Product Hunter extension in the Chrome profile signed into the intended eBay account and Amazon.
- Choose one of the five eBay computers: M0, 2, 6, 0, or M1.

### Exact Steps

1. Open GLDN Product Hunter and select Open Product Hunter.
2. Choose the eBay computer for this signed-in Chrome profile.
3. Click Scan Active Listings and leave the inactive eBay worker tab available until every 200-row page and the final count are verified.
4. If eBay live scanning is unavailable, download its current All active listings CSV and choose Import Active Listings CSV.
5. Confirm the indexed listing count, decoded ASIN count, account label, and Last verified time.
6. Enter any useful search words, leave Exclude products already active on eBay enabled, and start the Amazon hunt.
7. Review Excluded rows for exact active SKU/ASIN matches and Review rows for exact normalized-title duplicates, conditional policies, or unreadable evidence.
8. Copy evidence for Preflight candidates and run it through Listing Policy Check before Bulk Poster.

### Approval Stop

The guard never edits eBay and requires no marketplace approval. Any later EcomSniper listing action retains its own explicit approval boundary.

### Expected Output

A computer-bound verified Active Listings index, duplicate decisions in the audit CSV, and integrity-checked evidence bundles for eligible Preflight candidates.

### Failure Recovery

- A partial scan never replaces the prior verified index.
- If eBay displays a browser check, complete it in the saved worker tab and click Resume Scan.
- If the Active Listings total changes during scanning, stop and rerun after eBay settles.
- Protected hunts cannot start without a verified index for the selected computer unless the operator explicitly disables the guard.

### Evidence

The complete scanner, CSV import, exact SKU/ASIN exclusion, title-review, computer binding, permission boundary, and fail-closed behavior are deterministic-test proven. A current signed-in Profile 2 full scan remains the live gate.


<a id="sniping"></a>
## Sniping Workflow

**Matrix:** C-03

**Evidence status:** PENDING USER REVIEW

**Purpose:** Choose close competitors, verify exact products, enforce economics, and stop at a read-only review.

### Prerequisites

- An exact Amazon product page shows a valid ASIN and price.
- The user is prepared to manually confirm product identity and EcomSniper private-page steps.

### Exact Steps

1. Click Start Sniping Workflow from the exact Amazon product.
2. Review the capped eBay candidate set returned to Amazon.
3. Open source links and manually confirm title/brand, image, pack, size, color, and variant.
4. Save one verified seller only when it looks like a matching dropshipper.
5. Scan that seller in EcomSniper and select a proven recent-selling winner.
6. Capture the winner on eBay and open the exact Product Hunter match.
7. Review markup, exact $0.05 undercut, fee, spread, and conservative profit.
8. Save Read-Only Review only after exact identity confirmation.

### Approval Stop

The workflow must stop at read-only review. It cannot create, edit, or submit an eBay listing.

### Expected Output

A saved read-only seller/winner/product/economics review with no listing action.

### Failure Recovery

- Markup alone never proves an Amazon match.
- A mismatch or unprofitable result cannot advance.
- EcomSniper continuation remains unverified and must stay manual.

### Evidence

A recorded Profile 2 candidate and 80.1% markup proof exists, but the user deferred review and EcomSniper continuation remains unverified.


<a id="poshmark-stats"></a>
## Poshmark Stats

**Matrix:** P-01, P-02

**Evidence status:** LIVE PASS

**Purpose:** Review requested closet statistics and save one snapshot per Chicago day with deltas.

### Prerequisites

- The signed-in My Posh Stats page is open.
- Computer 7, M0, or the combined computer 0 profile is saved correctly.

### Exact Steps

1. Open My Posh Stats.
2. Click Scan Posh Stats.
3. Review shipped orders, days to ship, cancellations, returns, removed listings, profile and available listings, ratings, and requested totals.
4. Click Save Poshmark Stats.
5. Confirm the dashboard latest row and daily history/deltas.

### Approval Stop

Saving reviewed stats needs confirmation but performs no marketplace write.

### Expected Output

One latest snapshot and one upserted daily history row for dashboard computer 7.

### Failure Recovery

- Do not save if the signed-in closet identity is wrong.
- Same-day saves update one row instead of adding duplicates.
- Legacy same-day duplicates are repaired before deltas rebuild.

### Evidence

All requested Profile 2 metrics and dashboard/history readbacks are live-proven.


<a id="poshmark-profit"></a>
## Poshmark Sales and Profit

**Matrix:** P-03, P-04, P-05, P-06, P-07

**Evidence status:** PARTIAL

**Purpose:** Decode the sale SKU, find the exact Amazon order-item cost, and save deduplicated profit evidence.

### Prerequisites

- The signed-in Poshmark sale order shows earnings and an EcomSniper SKU.
- Signed-in Amazon Orders is available in the same Chrome profile.

### Exact Steps

1. Open the Poshmark sale order and click Capture Order Profit.
2. If needed, click Open Amazon Orders for ASIN.
3. Verify the decoded SKU ASIN against an exact Amazon order-details item row.
4. On Amazon, click Review & Copy Amazon Info.
5. Return to Poshmark and click Capture Order Profit again.
6. Review earnings, per-item Amazon cost, profit, margin, SKU, ASIN, and supplier order.
7. Click Save Profit only when every identity matches.
8. Use Capture Visible Sales separately for the quick sales list import.

### Approval Stop

Saving reviewed profit needs confirmation but performs no marketplace write or purchase.

### Expected Output

One upserted Marketplace Profit History row and computer 7 profit row with exact supplier evidence.

### Failure Recovery

- Never use EcomSniper markup, product-page price, checkout total, or a different order.
- A missing, stale, redirected, extra, or mismatched ASIN blocks Save.
- Visible Sales import remains partial and must not be treated as full profit proof.

### Evidence

Ten exact Profile 2 order-cost/profit matches are live-proven. The separate visible-sales import lacks current-version dashboard readback.


<a id="poshmark-profit-backfill"></a>
## Historical Poshmark Profit Backfill

**Matrix:** P-08

**Evidence status:** LIVE PASS

**Purpose:** Index paginated Poshmark sales by range or calendar month, read each exact SKU-linked order, allocate exact Amazon purchase units once, and stage a review before any spreadsheet write.

### Prerequisites

- Use the Chrome profile already signed into both Poshmark and Amazon.
- The saved computer must be Poshmark-enabled.
- Set the Amazon profile label if supplier-profile reporting is required.

### Exact Steps

1. Open Workflows in the popup, or click Historical Profit Backfill on a Poshmark page, and choose Current sale, Pilot, New since last sync, Last 90 days, One month, or All sales.
2. For the initial history, use One month and enter YYYY-MM, such as 2026-04 for April 2026. Month-by-month is recommended; All sales is available for a deliberate full-history migration but creates a much larger review and recovery surface.
3. Start or Resume opens one reusable Profit Run Progress tab. Keep it open to see the current phase, current order or ASIN, exact and unresolved counts, errors, pause reason, and destination tab without interrupting the signed-in worker.
4. Let the single background worker switch Poshmark to Show 100 and index only the selected range or month.
5. Let the worker open each Poshmark sale detail and decode every EcomSniper SKU into an exact ASIN.
6. Let it search all matching Amazon order result pages and open each exact order detail in the same worker tab.
7. Review every row, including earnings, exact Amazon item cost, supplier order, unresolved reason, and attempted Amazon profile.
8. Approve the exact month and live row count before creating or updating the month tab; unresolved costs remain blank and enter the shared queue.
9. After a confirmed, non-queued sync, GLDN Ops opens or focuses the actual Poshmark profit workbook. Use the progress page workbook buttons at any time to inspect existing saved rows; unsynced work never appears there.
10. On another signed-in Amazon Chrome profile, use Resolve Missing Amazon Costs to retry open queue rows, then approve the exact resolution count.
11. Repeat each missing historical month once, then use New since last sync for ongoing additions. The dashboard totals the saved monthly tabs without rescanning completed sales.

### Approval Stop

STOP at the review. A month write requires APPROVE SYNC POSHMARK YYYY-MM N, and a cross-profile resolution requires APPROVE RESOLVE POSHMARK COSTS N.

### Expected Output

A resumable checkpoint, one-use Amazon unit ledger, a formatted month tab, exact profit rows, and a shared unresolved-cost queue that can be completed from another signed-in Amazon profile without duplicate sales.

### Failure Recovery

- Pause at Safe Checkpoint before closing the worker tab.
- If the popup closes, reopen the durable Profit Run Progress page; it reads the saved checkpoint and never starts a duplicate run.
- If a worker tab closes, becomes blank, or stops reporting progress, GLDN Ops pauses at the exact checkpoint instead of restarting or writing rows.
- A failed signed-in worker tab is preserved for inspection and Resume; deliberate Pause closes only the worker and retains progress.
- Missing or ambiguous Amazon costs remain blank rather than becoming zero.
- Use Resolve Missing Amazon Costs from another signed-in Amazon profile; every attempted profile is retained.
- Never substitute EcomSniper markup, a product-page price, cart total, checkout total, or a different Amazon order.

### Evidence

The original exact single-order path is live-proven in Profile 2. v3.11.35 added month filtering, formatted monthly output, unresolved-cost queuing, and cross-profile resolution. v3.11.36 through v3.11.41 hardened empty-page rejection, reload recovery, complete page loading, pagination, Show 100 selection, and review-time detail repair. Dashboard deployment @42 is live. The approved April 2026 run saved 317 unique reviewed orders: 260 exact Amazon costs and 57 unresolved costs retained blank and queued without duplicate sales. v3.11.42 aligns approval with every reviewed row, uses deterministic durable batches, and closes completed worker checkpoints. The approved May 2026 sheet already contains 386 reviewed orders and must not be restarted or duplicated. v3.12.27 adds closed, blank, and silent-worker recovery with a preserved signed-in failure tab and exact Resume checkpoint. v3.12.28 adds a durable live progress page and opens the real workbook only after a confirmed non-queued sync.


<a id="tasks-automation"></a>
## Tasks Reminders and Auto-Completion

**Matrix:** F-10, T-04, T-05, T-06

**Evidence status:** LIVE PASS

**Purpose:** Keep task order safe, show stale warnings, and check only exact proven workflow completions.

### Prerequisites

- The shared Tasks sheet retains its task labels and computer headers.

### Exact Steps

1. Run the read-only schema audit after changing task labels or computer headers.
2. Require every header and target label to match exactly once before a Tasks write.
3. Review daily stale warnings after more than three days.
4. Review NEED TO SNIPE after more than five days since the latest computer timestamp.
5. Review the Subscribe & Save reminder beginning one day before month end.
6. Allow only seller metrics, listing limits, Mark as Shipped, and exact zero-remaining Move .99 proof to auto-check directly.
7. Keep one Amazon Subscribe & Save proof per cleared Chrome profile; a single profile cannot check the ALL Amazon Accounts row.
8. Require explicit all-profile proof and the exact token APPROVE ALL AMAZON PROFILES N before that monthly row can be checked.
9. Keep the second-round row manual.

### Approval Stop

No Tasks checkbox may stand in for marketplace approval. Review-ready or partial states cannot auto-check completion.

### Expected Output

Label-based warnings and idempotent, computer-specific checkbox updates.

### Failure Recovery

- A missing or duplicate task label/header must stop the write until the schema is corrected.
- Row moves are safe only because integrations locate unique task labels.
- Poshmark-only cells remain grey.
- Reverse cleanup, EcomSniper handoffs, sniping, and second-round tasks never auto-check.

### Evidence

Production schema audit, threshold, stale reminder, layout, allowlist, temporary-sheet cleanup, and exact computer-column proofs are live-passed. F-10 proof: https://drive.google.com/file/d/1LL8bus-SnrpPITUglPoX6K2uFi8Bz4uB/view?usp=drivesdk


<a id="diagnostics"></a>
## Diagnostics, Backup, and Interface Settings

**Matrix:** F-11, F-12, U-02

**Evidence status:** PARTIAL

**Purpose:** Capture failures before resetting and preserve per-profile settings across updates.

### Prerequisites

- The popup can open.

### Exact Steps

1. Use Settings to choose theme and transparency.
2. Click Copy Settings Backup before updates or profile moves.
3. Use Status to run Feature Health Check.
4. After a failure, click Copy Full Diagnostic Report before Reset.
5. Use Copy Error Log for a shorter page-error report.
6. Clear Error Log only after the issue is captured.
7. Restore settings from the copied backup and verify identity and categories.

### Approval Stop

Diagnostics and settings must not trigger marketplace actions.

### Expected Output

Health report, error log, diagnostic report, and restorable settings backup.

### Failure Recovery

- Do not clear evidence before copying it.
- Update & Reload opens a separate progress tab. Helper v1.3.0 keeps status available during verified downloads; closing the popup does not cancel the job.
- If an older helper is already timing out, download and run the latest GLDN Setup once on that computer, then reload the existing extension. Extension-only updates cannot replace the Windows helper.
- A timeout is not proof that an update failed or succeeded. Check the progress screen and confirmed loaded version before repeating it.
- F-11 controlled error storage and export are live-proven in Profile 2.
- U-02 installed-popup tab persistence still needs manual confirmation.

### Evidence

Health diagnostics and the exact controlled error-log storage/export path are live-proven in Profile 2. Popup behavior and visuals are contract-proven; U-02 installed-popup tab persistence remains pending.


<a id="onboarding-interface"></a>
## Feature Tour, Themes, and Universal Access

**Matrix:** U-01, U-02, U-03

**Evidence status:** PARTIAL

**Purpose:** Teach every catalog feature, keep the panel readable, and expose safe global controls on ordinary webpages.

### Prerequisites

- GLDN Ops is loaded in the intended Chrome profile.
- The page is an ordinary http or https webpage; Chrome internal pages cannot run extension content scripts.

### Exact Steps

1. On first installation, use Next and Previous to review every feature, or click Skip for now.
2. Restart the tour from Start Feature Tour in the popup or the three-dot panel settings menu.
3. Open the full feature guide for exact recovery steps and evidence labels.
4. Choose a saved theme from Core, Limited Editions, or Retired Editions in Settings.
5. Use the three-swatch preview to confirm the selected window, surface, and accent palette.
6. Use each review window's 0%-100% transparency slider to reveal the webpage behind its shell, tables, fields, and controls.
7. Drag a review window by its title; double-click the title to reset its saved position.
8. Resize a review window from its lower-right corner and resize the floating panel from its handle.
9. Minimize or dock the panel to the right edge when it obstructs a webpage.
10. On unsupported sites, use only the safe global controls; marketplace actions appear only on their supported sites.

### Approval Stop

Theme, layout, tour, guide, dashboard, diagnostics, and stop controls perform no marketplace write. Marketplace approval boundaries remain unchanged.

### Expected Output

A skippable feature-by-feature tour, complete guide, 49 persisted themes, independently transparent, draggable and resizable review windows, seamless scrollbars, and a safe panel on ordinary webpages.

### Failure Recovery

- Use Reset panel layout if a saved panel size or position is awkward.
- Reopen the tour from the popup after skipping it.
- Chrome pages such as chrome://extensions cannot display the webpage panel; use the toolbar popup there.
- If a supported marketplace shows only global controls, reload that tab once after reloading the extension.

### Evidence

v3.8.2 proved all 49 theme options in signed-in Profile 2. v3.8.3 proved independent Poshmark and eBay review-window opacity, translucent inner surfaces, dragging, and saved position. v3.8.4 proved Poshmark Stats at true 0%: modal shell, inner table, theme pattern, and page backdrop all reached zero alpha while the everyday panel remained at 65%; 0% persisted after reopen; live money rows displayed $33,642.00 and $94,165.15; large counts used separators; and a clean repeat produced no new warnings or errors. The review was restored to 65% and closed without Save, with zero marketplace actions. Evidence: evidence/profile2-modal-opacity-currency-v384-2026-07-23/.


<a id="walmart"></a>
## Walmart Order Helper

**Matrix:** U-04

**Evidence status:** IMPLEMENTED, UNPROVEN

**Purpose:** Carry encoded order details into Walmart cart/checkout while preserving a manual final purchase.

### Prerequisites

- A Walmart link contains the intended auto-order details from a reviewed eBay handoff.

### Exact Steps

1. Open the encoded Walmart product link.
2. Confirm GLDN Ops removes customer data from the address bar after storing it locally.
3. Review the product and quantity.
4. Use Add / Checkout only on safe cart controls.
5. Use Fill Delivery Info at checkout.
6. Review customer, item, shipping, total, and payment values manually.

### Approval Stop

GLDN Ops must never click Place order or another final purchase control.

### Expected Output

A prepared Walmart checkout with no purchase submitted.

### Failure Recovery

- Stop if the item, quantity, address, price, shipping, or payment differs.
- This feature has syntax and package coverage only and must be treated as unproven until a dedicated gate.

### Evidence

Implemented and packaged, but no current signed-in live proof exists.
