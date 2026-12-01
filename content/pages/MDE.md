---
id: mde
domain: MDE
subdomain: null
tier: domain
verification_status: draft
complexity: Advanced
priority: Critical
sme_owner: Mediation/charging SME (Phase-1 discovery pending, final PD guide pending)
source_docs:
  - "DOC/MDE/MDE Product Catalog Product Description Guide_0.2_Draft_Dec12 (1).pdf (DRAFT version)"
kpi_count: null
alarm_count: null
feature_count: null
procedure_count: null
interface_count: null
tags: [charging, ccf, cdf, crdl, couchbase, kafka, provgw, draft, biggest-knowledge-gap]
related_nodes: [paco.provgw, paco.5gcore.udr, paco.5gcore.ccs]
last_verified: 2026-12-01
---

# MDE — Media/Data Engine & Mediation Layer **[DRAFT — lowest documentation maturity in the whole DOC tree]**

> **Confidence flag:** The only MDE source document is a **0.2 draft** PD guide. No `*_discovery.md` exists. Everything below is reconstructed from alarm/namespace patterns and classifier descriptions in `Testing/mde_analysis/` (built for a router-training task, not a content extraction task). This page exists to show the template works even for the weakest-grounded domain — it must be the **first domain re-verified** against a released (non-draft) PD guide before being published to end users as fact.

## 1. Overview
MDE sits at the intersection of media/charging mediation and shared data-layer infrastructure. Router-training classifier code describes its domain as "media/charging engine: media, CCF/CDF charging" (Charging Collection Function / Charging Data Function), and real alarm data shows it operates the CRDL (Couchbase-based) data layer backing multiple NFs, plus ProvGW and Kafka integration points.

## 2. Architecture
Appears to be a Kubernetes-hosted microservice layer — alarm data references pods like `crdldb-mde-crdladmin-N` and namespaces `crdldb-mde`/`crdldb-udr`, implying the CRDL (Couchbase) database cluster is shared infrastructure serving both MDE and PACO's UDR. *(inferred — confirm against real PD guide's architecture chapter.)*

## 3. Components
| Component | Role (inferred, needs verification) |
|---|---|
| Media/Charging Engine | CCF/CDF hooks, media handling, transcoding/codec references |
| CRDL Data Layer | Couchbase "Cloud Range Data Layer" persistence (pods: `crdlcluster-N`, `crdladmin-N`) — also backs PACO's UDR |
| ProvGW Integration | Provisioning event hand-off (~28 related queries observed in router-training corpus) |
| Kafka Event Pipeline | Async eventing/data pipeline (~131 related queries observed) |

## 4. Interfaces
Not yet extracted. Known touchpoints: ProvGW→MDE (provisioning events), MDE→CRDL (Couchbase XDCR replication — seen in alarm name `CRDL XDCR Pending Mutations Check`).

## 5. Features
Not yet extracted — draft PD guide needs a full Phase-1 discovery pass.

## 6. Procedures
Not yet extracted.

## 7. KPIs
Not available — no counters guide identified.

## 8. Alarms
Not formally catalogued, but real alarm *instances* seen in router-training data include:
- `CRDL XDCR Pending Mutations Check` (severity: Major) — Couchbase cross-datacenter-replication backlog on `crdldb-udr`/`crdldb-mde` pods.
- `Not In Healthy State` (SmartAlarm, severity: Critical) — pod-level DB health check failure (e.g. `persistdb_billing` DB marked unhealthy).

## 9. Troubleshooting
*(derived from real alarm/namespace evidence, not a documented troubleshooting guide)*
- **Symptom:** `CRDL XDCR Pending Mutations Check` fires → **check** replication lag (`changesLeft` metric) on the named bucket (e.g. `persistdb_rgw`) between CRDL cluster nodes.
- **Symptom:** "Not In Healthy State" alarm on a billing-related DB → **check** the specific pod (`crdldb-mde-crdladmin-N`) and which DB (e.g. `persistdb_billing`) is reporting unhealthy vs. healthy node counts.

## 10. Real Production Scenarios
*(from real alarm data in `Testing/mde_analysis/mde_templates.csv` — phrased as actual tickets)*
1. "Investigate alarm 'CRDL XDCR Pending Mutations Check' in namespace crdldb-udr on pod crdlcluster-2 (severity: Major) — NOK: changesLeft of persistdb_rgw is high (21,730,682)."
2. "Investigate alarm 'Not In Healthy State' in namespace crdldb-mde (severity: Critical) — Pod crdldb-mde-crdladmin-0, DB persistdb_billing, Healthy: 10, Not Healthy: 1."

## 11. Interview Questions
*(generated — validate with SME; several are intentionally about the documentation gap itself since that's the current reality of this domain)*
1. (Beginner) What does CRDL stand for and what database technology backs it?
2. (Beginner) Why might MDE and PACO's UDR share the same CRDL data layer?
3. (Intermediate) What does an XDCR "Pending Mutations" alarm actually indicate about replication health?
4. (Advanced) How would you distinguish an MDE-side CRDL issue from a platform/infrastructure (Couchbase cluster) issue given only an alarm name and a namespace?
5. (Expert) What's your plan to convert this draft page into a `verified` one — what source docs are missing and what's the extraction order?

## 12. Learning Path
Beginner: What MDE is believed to do (media/charging mediation) → Intermediate: CRDL data layer and its shared role with UDR → Advanced: Kafka/ProvGW integration points → Expert: lead the Phase-1 discovery pass that resolves this domain's `draft` status.

## 13. Dependency Mapping
| Depends On | Depended On By |
|---|---|
| ProvGW (provisioning events), Kafka (eventing) | PACO UDR (shares CRDL data layer) |

## 14. Knowledge Graph Relationships
```
(MDE) -[DEPENDS_ON]-> (ProvGW)
(MDE) -[USES]-> (CRDL Data Layer)
(UDR) -[USES]-> (CRDL Data Layer)   // shared infrastructure, not a direct MDE<->UDR dependency
(MDE) -[DOCUMENTED_IN]-> (MDE_Product_Catalog_PD_Guide_Draft_0.2)
(MDE) -[NEEDS_DISCOVERY_PASS]-> (MDE)   // highest-priority backlog item in the whole taxonomy
```
