---
id: mco
domain: MCO
subdomain: null
tier: domain
verification_status: draft
complexity: Intermediate
priority: High
sme_owner: Messaging/SMS SME (Phase-1 discovery pending)
source_docs:
  - "DOC/MCO/MCO_R3.0-08.08_PD_B13 1.pdf (PD guide — not yet put through Phase-1 discovery)"
kpi_count: null
alarm_count: null
feature_count: null
procedure_count: null
interface_count: null
tags: [sms, smpp, ucp, sri, mnp, hlr, anti-spam, charging, draft]
related_nodes: [paco.5gcore.aaa, paco.5gcore.ccs, paco.epc.mme]
last_verified: 2026-12-01
---

# MCO — Message Controller (SMS / MO-MT Messaging Gateway) **[DRAFT]**

> **Confidence flag:** No `*_discovery.md` exists for MCO yet. Everything below the Overview is reconstructed from the regex component list in `Testing/mco_routing/analyze_mco.py` (built by a prior reading pass of the PD guide for a different purpose — query routing classification) rather than a dedicated Phase-1 discovery extraction. Treat module names as directionally correct but **verify counter/alarm/feature counts against the PD guide before publishing to end users.**

## 1. Overview
MCO is the Message Controller: a carrier-grade SMS gateway handling mobile-originated/terminated (MO/MT) messaging, protocol interworking (SMPP/UCP), routing lookups (SRI/HLR/MNP), and message-level charging. Acronym and domain confirmed from router-training classifier descriptions in this workspace (`"mco-worker": "Message Controller: SMSC/MO-MT messaging, SRI, SMPP"`).

## 2. Architecture
Clustered message-routing platform with node/instance affinity (messages for a given subscriber context stick to the node that cached the relevant SRI/MT-FSM lookup) — *inferred from classifier regex `cluster/node ownership`, needs confirmation against the PD guide's actual architecture chapter.*

## 3. Components
| Component | Role (inferred) |
|---|---|
| SMS Protocols | SMPP, UCP/XSer, ADMI, UGC/IFX, SMTP/MM4 — external protocol interfaces |
| Routing & Lookup | SRI/MT-FSM/MNP/HLR queries, LDAP, ENUM, TCAP/SCCP, address normalization (TON/NPI) |
| Policy & Rules Engine | RBDL rules (Lua), anti-spam/anti-flood/screening, UDH/port filtering |
| Charging | CCR/CDR/SDR generation |
| Platform | Cluster/node ownership, translations, calendars, FDA |

## 4. Interfaces
Not yet extracted — needs Phase-1 discovery pass against the PD guide's interface chapter. Known peer touchpoints (from query-routing data): HLR/MAP for SRI, SMSC peers over SMPP, charging system over CCR/CDR/SDR.

## 5. Features
Not yet extracted into a named feature list — PD guide §(unidentified) likely contains this; run Phase-1 discovery.

## 6. Procedures
Not yet extracted. Known procedure-shaped evidence from query corpus: MT-FSM/SRI cache lookup and cluster affinity, grey-route detection (anti-spam), service-point ordering for transactional vs. store-and-forward acknowledgement.

## 7. KPIs
Not available — no Performance Counters guide identified in `DOC/MCO/` yet (only one PD PDF present). First action item: locate/obtain a counters guide if one exists, or confirm none does.

## 8. Alarms
Not available — same gap as KPIs.

## 9. Troubleshooting
*(derived from router-training wrong-rate analysis in `Testing/mco_routing/`, not a documented troubleshooting guide)*
- **Symptom:** MT-FSM reaches a different node than the SRI request → **check** cluster affinity / whether cached SRI data was available on that node.
- **Symptom:** Grey-route alert for home-routed MT traffic → **check** originator's network association vs. expected route (anti-spam/anti-flood screening).
- **Symptom:** MO routing and SMSC share an instance, MO response delayed → **check** role-specific processing order and service-point interaction.

## 10. Real Production Scenarios
*(from real query corpus in `Testing/mco_routing/mco_wrong_queries_explained.csv` — phrased as actual NOC-style tickets)*
1. "A grey-route alert has appeared for home-routed MT traffic; verify the originator's network association and compare the observed signaling path with the expected route."
2. "The MT-FSM reached a different node than the SRI request; check cluster affinity and whether the cached SRI data was available there."
3. "Which configured service-centre address on the MAP layer identified the MVNO or charging treatment?"

## 11. Interview Questions
*(generated — validate with SME)*
1. (Beginner) What does MO/MT mean in SMS messaging?
2. (Beginner) What is SRI and why does MT delivery need it?
3. (Intermediate) Why would MT-FSM and SRI need to resolve to the same cluster node?
4. (Intermediate) What's the difference between a grey route and a normal A2P/P2P route?
5. (Advanced) How does the RBDL/Lua rules engine fit into anti-spam/anti-flood screening?
6. (Expert) Design the Phase-1 discovery checklist you'd run against the MCO PD guide to close the KPI/alarm gap.

## 12. Learning Path
Beginner: SMS basics (MO/MT, SMPP) → Intermediate: Routing & Lookup (SRI/HLR/MNP) → Advanced: Policy & Rules Engine (anti-spam, RBDL) → Expert: Cluster/node-affinity troubleshooting + charging reconciliation. **Gate:** do not advance to Expert claims about MCO until a real discovery.md exists.

## 13. Dependency Mapping
| Depends On | Depended On By |
|---|---|
| HLR/MAP-equivalent lookup (PACO AAA/MME side) | CCS (charging) |

## 14. Knowledge Graph Relationships
```
(MCO) -[COMMUNICATES_WITH {interface:"SRI/MAP"}]-> (MME/HLR-equivalent)
(MCO) -[COMMUNICATES_WITH {interface:"CCR/CDR/SDR"}]-> (CCS)
(MCO) -[DOCUMENTED_IN]-> (MCO_R3.0-08.08_PD_B13)
(MCO) -[NEEDS_DISCOVERY_PASS]-> (MCO)   // self-referential flag for pipeline: not yet Phase-1-verified
```
