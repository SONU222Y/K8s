---
id: paco.5gcore.amf
domain: PACO
parent_group: 5G Core
subdomain: AMF
tier: subdomain
verification_status: verified
complexity: Expert
priority: Critical
sme_owner: 5G Core SME
source_docs:
  - "Mavenir AMF Product and Features Description and Configuration Guide (Release 26.2, 676 pages)"
kpi_count: 165
alarm_count: 27
feature_count: 70
procedure_count: 27
interface_count: 26
tags: [5g-core, control-plane, registration, mobility, n2, n1, sbi, sctp, gnb, cclb, path-management, kubernetes-pod-lifecycle]
related_nodes: [paco.5gcore.smf, paco.5gcore.ausf, paco.5gcore.nrf, paco.epc.mme, paco.5gcore.sepp]
last_verified: 2026-12-01
---

# PACO → 5G Core → AMF (Access and Mobility Management Function)

## 1. Overview
AMF is the "where are you / are you allowed here" desk of the 5G core: it terminates NAS signalling from the UE over N1, manages N2 (NGAP) towards the gNB, and handles registration, connection, and mobility management. It's one of two fully-counted PACO NFs (165 KPIs, 27 alarms) alongside AUSF/MME/ePDG/SeGW/Media Engine/ProvGW.

## 2. Architecture
Cloud-native, stateless-microservice CNF running on Kubernetes; scales via pod addition/removal with "planned removal/addition notify" handshakes to avoid call drops during rolling upgrade or scale events. Includes an internal N2 load balancer (CCLB) with active/standby HA and SCTP multi-homing path management (MDPLB).

## 3. Components
| Component | Role |
|---|---|
| N2IWF | gNB-facing NGAP/SCTP termination, PWS (public warning system) relay |
| CCLB (Converged Core Load Balancer) | N2 SCTP session load-balancing, HA sync (active/standby) |
| MDPLB (data-plane LB) | Per-session/per-path packet forwarding, NAT, heartbeat |
| Path Management service | Pod-to-pod subscription for status-change events during scale/upgrade |
| GTP-C IWF | N26 interworking service for 4G↔5G mobility |
| Namf event-exposure (EE) | Subscription/notification service for consumer NFs |

## 4. Interfaces (26 total: 11 service-based, 14 reference points, Nsepp)
| Interface | Peer | Purpose |
|---|---|---|
| N1 | UE (via gNB) | NAS signalling |
| N2 | gNB | NGAP (registration, PWS, handover) |
| N11 / Namf_Comm | SMF | PDU session establishment coordination |
| Nausf | AUSF | UE authentication |
| Nudm | UDM (indirect) | Subscription data |
| Nnrf | NRF | NF discovery/registration |
| N26 | MME | 4G↔5G mobility (GTP-C IWF) |
| Nsepp | SEPP | Inter-PLMN roaming |

## 5. Features (70 total — representative sample)
69 numbered feature chapters (6.1-6.69) plus GTP-C filtering, covering: 5G registration (initial/mobility/periodic), N2 handover, SCTP multi-homing, overload control, pod scale-in/out with graceful notify, N26 interworking, PWS cell-broadcast relay, event exposure subscriptions.

## 6. Procedures (27 total — chapters 7.1-7.27)
UE registration, de-registration, service request, N2/Xn handover, paging, PDU session establishment hand-off to SMF, overload control activation, planned pod removal/addition (graceful scale), path-management subscription create/modify/delete.

## 7. KPIs (165 total)
| Category | Count |
|---|---|
| Performance (pod lifecycle: planned add/remove notify) | 42 |
| Network (SCTP/N2IWF associations) | 32 |
| Interface (N2IWF incl. PWS) | 29 |
| HTTP (SBI status codes) | 23 |
| Session | 18 |
| Registration | 10 |
| Subscriber | 6 |
| Memory | 4 |
| CPU | 1 |
*(full 165-row table in `PACO/dataset/AMF_discovery.md`)*

## 8. Alarms (27 total: 23 CCLB, 2 N26 link, 2 SEPP link)
Dominated by the converged-core load-balancer (CCLB) HA/session-sync alarm group (23), plus 2 N26-link and 2 SEPP-link alarms — reflecting that most AMF alarm surface is about N2 load-balancer redundancy, not the NAS/mobility logic itself.

## 9. Troubleshooting
- **Symptom:** gNB can't attach to core → **check** `AMF_N2IWF_SCTP_ESTABLISHMENT_FAIL_COUNT`, N2IWF association health.
- **Symptom:** No call drop expected during maintenance but UEs disconnect → **check** planned-removal notify req/rsp counters — if `RSP_SENT` ≠ `REQ_RCVD`, the graceful drain didn't complete before pod termination.
- **Symptom:** N2 traffic imbalance between paths → **check** MDPLB per-path packet counters for path-health asymmetry.
- **Symptom:** CCLB alarm active but traffic looks fine → **check** standby-side full-sync counters (`CCLB_HA_STANDBY_FULL_SYNC_*`) for silent replication lag before dismissing the alarm.

## 10. Real Production Scenarios
*(illustrative — validate with SME; style matches PACO query corpus)*
1. "After a rolling upgrade, did any UEs lose their session despite the planned-removal graceful-drain procedure? Compare `PLANNED_REMOVAL_NOTIFY_REQ_RCVD` vs `_RSP_SENT` counts for the affected pod."
2. "N2 throughput looks capped — correlate `CCLB_MDP_CPU_USAGE_PERCENT` against gNB-reported SCTP association counts to rule out load-balancer CPU saturation."
3. "A single AMF pod shows isolated SCTP establishment failures — is this a path-specific (MDPLB) issue or a full N2IWF outage?"

## 11. Interview Questions
1. (Beginner) What does AMF do in one sentence?
2. (Beginner) What's the difference between N1 and N2?
3. (Intermediate) Why does AMF have a CCLB component — what problem does it solve?
4. (Intermediate) What's the purpose of the "planned removal/addition notify" counters?
5. (Advanced) Explain the role of N26/GTP-C IWF in 4G↔5G mobility.
6. (Advanced) How would you distinguish a CCLB HA sync issue from an actual N2IWF SCTP failure using only counters?
7. (Expert) Design an SLO: which KPI categories would you combine to detect "silent capacity degradation" before it causes an outage?

## 12. Learning Path
Beginner: Overview + N1/N2 interfaces → Intermediate: Registration/Session/Subscriber KPI categories → Advanced: CCLB/MDPLB load-balancer internals + N26 interworking → Expert: Full pod-lifecycle (scale-in/out, graceful drain) troubleshooting using Performance-category counters.

## 13. Dependency Mapping
| Depends On | Depended On By |
|---|---|
| NRF (discovery), AUSF (auth), SEPP (roaming) | SMF (session establishment trigger), MME (N26 mobility) |

## 14. Knowledge Graph Relationships
```
(AMF) -[COMMUNICATES_WITH {interface:"N11/Namf_Comm"}]-> (SMF)
(AMF) -[COMMUNICATES_WITH {interface:"Nausf"}]-> (AUSF)
(AMF) -[DEPENDS_ON {interface:"Nnrf"}]-> (NRF)
(AMF) -[ROUTES_THROUGH]-> (SCP)
(AMF) -[ROUTES_THROUGH {interface:"Nsepp"}]-> (SEPP)
(MME) -[COMMUNICATES_WITH {interface:"N26"}]-> (AMF)
(AMF) -[RAISES]-> (Alarm-group: CCLB HA/session-sync)
(AMF) -[DOCUMENTED_IN]-> (Mavenir_AMF_Product_Feature_Description_Configuration_Guide)
```
