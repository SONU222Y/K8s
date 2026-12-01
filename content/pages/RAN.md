---
id: ran
domain: RAN
subdomain: null
tier: domain
verification_status: conceptual
complexity: Advanced
priority: High
sme_owner: RAN SME
source_docs:
  - "5G-NR RAN Architecture (1).pdf"
  - "O-RAN.WG1.O-RAN-Architecture-Description-v03.00 (1).pdf"
  - "Mavenir RAN NTN NB-IoT 252 Solution Description Guide (1).pdf"
  - "Mavenir_NR_NTN_RAN_Solution_HLD_v1.0 (1).pdf"
  - "Mavenir_RAN_NR_NTN_261_Feature_Description (1).pdf"
  - "Mavenir_NR_261_Solution_Description_Guide (1).pdf"
  - "Mavenir_4G_RAN_Installation and Deployment Guide (1).pdf"
  - "LEARNINGS/03_RAN_Part1.md .. 06_RAN_Part4.md (personal study notes)"
kpi_count: null
alarm_count: null
feature_count: null
procedure_count: null
interface_count: null
tags: [gnb, enb, cu-du-ru, o-ran, ntn, nb-iot, bring-up, cell-lock, beam-port, tx-mute]
related_nodes: [paco.epc.mme, paco.5gcore.amf]
last_verified: 2026-12-01
---

# RAN — Radio Access Network

## 1. Overview
RAN covers the radio-side network: antennas, eNB/gNB, the CU/DU/RU functional split, O-RAN's open interfaces, and Non-Terrestrial Network (satellite/NB-IoT) extensions. Unlike IMS/PACO/CMS, there is **no counter-level `dataset/` extraction yet** for RAN — this page is built from the personal-study notes in `LEARNINGS/03-06`, which are conceptually accurate but not a PDF-by-PDF Phase-1 discovery pass.

## 2. Architecture
gNB/eNB split into CU (Centralized Unit), DU (Distributed Unit), RU (Radio Unit) with varying functional-split options; O-RAN defines open, multi-vendor interfaces (O1 management, O2 cloud, A1 policy, E2 near-RT RIC, Open Fronthaul) across this split. NTN extends the access layer via satellite backhaul/access and NB-IoT.

## 3. Components
| Subdomain | Role |
|---|---|
| Architecture | gNB/eNB, CU/DU/RU split, antenna/radio link fundamentals |
| O-RAN | Open interfaces across the disaggregated RAN (O1/O2/A1/E2/Fronthaul) |
| NTN | Satellite non-terrestrial access + NB-IoT |
| NR Solution | Mavenir's commercial 5G NR 261/262 feature/solution set |
| Installation & Deployment | 4G RAN install/deploy sequencing (Day 0) |
| Procedures | Bring-up, NR cell lock/unlock, NB-IoT DU lock/unlock, beam-port disable, Tx mute/unmute |
| Configuration & Lifecycle | Day 0/1/2 model, upgrade/rollback (mCMS), HA, ephemeris file input |
| Failure Trees | Top-10 troubleshooting decision trees |
| Business View | Revenue/cost mapping, vendor monetization |

## 4. Interfaces
O1 (management), O2 (cloud infra), A1 (RIC policy), E2 (near-RT RIC control), Open Fronthaul (CU/DU↔RU); plus standard 3GPP N1/N2 towards the 5G core (AMF) — see PACO AMF page for the core-side view of N2.

## 5. Features
Antenna/radio link fundamentals; eNB vs gNB vs NB-IoT node types; CU/DU/RU functional split options; O-RAN disaggregation; NTN satellite backhaul/access; NR 261/262 commercial feature set.

## 6. Procedures
Site bring-up (first start of a radio site); NR cell lock/unlock; NB-IoT DU (L1 Combiner) lock/unlock; beam-port disable; Tx mute/unmute; 4G install order; upgrade/rollback via mCMS; ephemeris file as a daily config input for NTN.

## 7. KPIs
Not available in the current dataset — RAN has no Performance Counters guide processed yet. (Would be the next Phase-1 discovery target after MCO/MDE.)

## 8. Alarms
Not formally catalogued yet. See Failure Trees (§9) for symptom-level detail captured in personal study notes instead.

## 9. Troubleshooting (Top-10 failure trees, abbreviated)
- **F1:** New site not on air after installation → work through the installation-order checklist first (Day 0 steps).
- **F2:** Cell admin UNLOCKED but no traffic, `EID_NBIOT_NR_RX_NO_PKT` active → check RU/DU link and beam-port state before assuming a core-side (AMF) problem.
- *(remaining 8 trees documented in `LEARNINGS/05_RAN_Part3.md` — not duplicated here to avoid drift from the single source)*

## 10. Real Production Scenarios
*(illustrative — validate with SME; RAN has no query corpus yet unlike IMS/PACO)*
1. "A new NR site shows all cells unlocked but zero RX packets — is this a beam-port, DU-lock, or core-registration issue?"
2. "An upgrade via mCMS rollback leaves a site in a degraded HA state — what Day 2 lifecycle step was likely skipped?"

## 11. Interview Questions
1. (Beginner) What's the difference between CU, DU and RU?
2. (Beginner) What does O-RAN's E2 interface do?
3. (Intermediate) Why would NTN need an ephemeris file as a daily configuration input?
4. (Intermediate) Walk through the 4G RAN install order at a high level.
5. (Advanced) How do you distinguish "cell unlocked but no traffic" caused by RAN-side (beam/DU) issues vs. core-side (AMF/registration) issues?
6. (Expert) Design the Phase-1 discovery plan to bring RAN's documentation maturity up to IMS/PACO level (counters, alarms, formal dataset).

## 12. Learning Path
Beginner: Architecture (CU/DU/RU, O-RAN) → Intermediate: Procedures (bring-up, lock/unlock) → Advanced: Configuration & Lifecycle (Day 0/1/2, upgrade/rollback) + NTN → Expert: Failure Trees applied to a live ticket, then Business View for commercial framing.

## 13. Dependency Mapping
| Depends On | Depended On By |
|---|---|
| — (radio-side, feeds into core) | PACO (AMF registration/mobility is triggered by RAN-side attach events) |

## 14. Knowledge Graph Relationships
```
(RAN) -[FEEDS_INTO]-> (PACO)
(O-RAN) -[SPECIALIZES]-> (RAN Architecture)
(NTN) -[EXTENDS]-> (RAN Architecture)
(RAN) -[NEEDS_DISCOVERY_PASS]-> (RAN)   // no dataset/ folder yet, unlike IMS/PACO/CMS
```
