---
title: Production Accounting & Reconciliation
slug: production-accounting
category: Governance & Trust
priority: standard
---

# Production Accounting & Reconciliation

## 1. Purpose
Production Accounting & Reconciliation is where every barrel and every molecule is balanced, valued, and tied back to the books. It closes the loop between operational claims (what PRISM said happened) and financial truth (what was bought, produced, sold, and inventoried), giving auditors and executives confidence that the platform's reported margin uplift is real.

## 2. Primary Users & Roles
- **Production Accountant** — owns daily and monthly material balances.
- **Controller / Finance** — reconciles operational and financial books.
- **Inventory Reconciliation Specialist** — investigates losses and gains.
- **Tax Analyst** — aligns volumes with excise and tax filings.
- **Auditor (Internal/External)** — reviews close packages and adjustments.

## 3. Key Capabilities
- Daily and monthly material-balance close with auto-reconciliation.
- Loss/gain investigation workspace with root-cause tagging.
- Custody-transfer measurement validation against contract terms.
- Yield-claim reconciliation against PI System and lab data.
- Adjustment workflow with approvals and audit log.
- Exchange and JV reconciliation with counterparty drift alerts.
- Tax-volume reporting (excise, severance) export.
- Variance analytics linking unexplained losses to upstream subapps.

## 4. Data Inputs
- PI System metering and tank-gauging tags (1-minute).
- Lab properties for volume corrections (batch).
- SAP movement, purchase, and sales documents (near real-time).
- Custody-transfer meter proving and certificate data (event-driven).
- Crude Scheduling and Logistics movement records (event-driven).
- Blending certificates and finished-product certificates (event-driven).

## 5. Data Outputs & Downstream Consumers
Publishes reconciled production volumes, loss/gain results, and adjustment journals to **SAP/finance**, **Margin Intelligence** (truth-up baseline), **Inventory & Working Capital**, and external regulatory filings. Validated yields feed back to **Yield & Product Slate** for backtesting.

## 6. KPIs & Success Metrics
- Daily close completion: by 09:00 next day, 95%+.
- Monthly close completion: within 5 business days.
- Unexplained loss/gain: under 0.3% of throughput.
- Audit adjustments after close: under $X material threshold.
- Custody-meter proving compliance: 100%.

## 7. Integration Points
Provides the "truth-up" volumes that allow Margin Intelligence to reconcile claimed vs. realized margin. Feeds Working Capital with reconciled inventory. Knowledge-graph edges link movement events to financial documents to reconciled balances, closing the loop on every transaction.

## 8. UI / Multimonitor Considerations
Primary view is a material-balance grid by site, stream, and period with variance heatmap. Supporting panels: investigation workspace, adjustment queue, exchange-balance view. Second-monitor mode is rarely needed but supports a chromeless close-room view; refresh cadence is hourly during close, daily otherwise.

## 9. Constraints & Open Questions
- Close timing is governed by finance calendar and SOX controls.
- Some volumes are tax-sensitive and must be locked once reported.
- Open: how to handle real-time "preliminary" margin claims without confusing finance.
- Open: integration depth with hydrocarbon-accounting tools (e.g., P2, Quorum).
