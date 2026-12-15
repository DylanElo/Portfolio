# Dylan Elo — Technical Implementation & Integrations Portfolio

**Live Site:** [dylanelo.github.io/Portfolio](https://dylanelo.github.io/Portfolio/)

Portfolio showcasing **Technical Implementation, XML/API Integrations, Operational Data Scoping, and Production-Safe Workflow Automation** for travel and SaaS platforms—built with Vite, vanilla JavaScript, and modern CSS.

---

## Confidentiality & Clean-Room Firewall

All case studies and interactive browser demos follow a strict two-rule confidentiality firewall:
1. **No partner, vendor, or internal project attribution** inside case studies or tools (employer history remains strictly high-level on the Experience timeline).
2. **No proprietary code, DOM selectors, internal schemas, or commercial volumes**—engineering patterns are demonstrated using public **OpenTravel Alliance (OTA) XML** standards and **100% synthetic datasets**.

---

## What's Inside

### Integration & Implementation Case Studies (`/case-studies/`)
1. **[Extending Hotel XML Integrations to Per-Person Occupancy & Meal Codes](./case-studies/per-person-xml-pricing.html)** — Isolating multi-room `AgeQualifyingCode` Pre-Book XML failures, aligning meal-plan attributes, and governing bilateral EN/JP vendor UAT sign-off.
2. **[Mitigating Ambiguous Timeout States & State Drift Across Booking Chains](./case-studies/connectivity-troubleshooting.html)** — Diagnosing 502/SSL gateway timeouts across a 5-hop booking flow, cutting circular escalations to single-ticket log packages, and pairing UI connectivity flags with a non-retry SOP.
3. **[From Hotel Inventory to Live Booking Flow](./case-studies/hotel-connectivity-onboarding.html)** — Consolidating ~35 hotel-published room/plan combinations into 6 sellable internal room concepts with end-to-end UAT.
4. **[Standardizing Connectivity Across a Multi-Property Hotel Group](./case-studies/multi-property-rollout.html)** — Governing a 5+ property group rollout with separated external/internal readiness gates.

### Clean-Room Interactive Sandboxes (`/tools/`)
1. **[Unstructured ERP Remarks Parser & Confidence Scorer](./tools/remarks-parser.html)** — Deterministic regex/rule pipeline parsing synthetic transport remarks into journey types and departure windows, filtering non-FIT group/ops noise, scoring statistical confidence tiers, and exporting JSON/CSV.
2. **[Guarded Bulk Rate & Stop-Sell Runner](./tools/bulk-runner.html)** — Clean-room simulator of the **Preview → Diff → Execute → Verify → Guarded Undo** pattern on a mock seasonal rate catalog, including simulated stale-write verification detection and revision-checked rollback.

---

## Local Development & Verification

```bash
npm ci
npm run qa      # Validates HTML structure, CSS braces, Vite entrypoints, and asset references
npm run dev     # Starts local Vite dev server
npm run build   # Builds multi-page production bundle to dist/
```
