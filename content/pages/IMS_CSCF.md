---
id: ims.cscf
domain: IMS
subdomain: CSCF
tier: subdomain
verification_status: verified
complexity: Expert
priority: Critical
sme_owner: IMS core SME
source_docs:
  - "Mavenir mOne CSCF Product Description (Version 3)"
  - "mOne IMS CSCF Performance Counters Reference 6.1 (v5)"
  - "mOne IMS Alarms and Events Guide 6.1"
  - "mOne IMS EMS Reference Guide 6.1 (V3)"
  - "mOne IMS Troubleshooting Guide 6.1"
  - "mOne CSCF CDR Implementation Specification 6.1"
  - "mOne MOPs (Backup/Restore, HW Install, Faulty HW Replacement, In-Service Patch Upgrade, Power On/Off, Security Hardening)"
kpi_count: 1178
alarm_count: 88
feature_count: 35
procedure_count: 36
interface_count: 9
tags: [sip, diameter, dns, enum, registration, session-control, cx, rf, i-cscf, s-cscf, ims-core]
related_nodes: [ims.hss, ims.tas, ims.uag, ims.cdb, ims.wsg]
last_verified: 2026-12-01
---

# IMS → CSCF (I-CSCF / S-CSCF)

## 1. Overview
The Call Session Control Function is the SIP registrar and session-routing core of IMS. I-CSCF interrogates HSS to find the right S-CSCF; S-CSCF performs registration, SIP session control, and charging-trigger to TAS. This is one of the richest-documented NFs in the whole DOC set: 1,178 KPIs, 88 named alarms.

## 2. Architecture
Carrier-grade telecom platform (mOne IMS 6.1), 1:1 redundancy, geo-redundant (DNS polling, direct polling, switchover/switch-back), EMS-managed (own fault/config/accounting/performance/security management planes).

## 3. Components
| Component | Role |
|---|---|
| I-CSCF | Entry point for incoming registrations/sessions; queries HSS (Cx) to locate S-CSCF; DNS lookups |
| S-CSCF | Registration, SIP event subscription/publication, SIP messaging, SIP VoIP control, AS invocation (ISC), charging (Rf) |
| EMS | Fault/Configuration/Accounting/Performance/Security management for the CSCF node |

## 4. Interfaces (9 total)
| Interface | Peer | Protocol | Purpose |
|---|---|---|---|
| Cx | HSS | Diameter | User authentication, S-CSCF assignment, location query |
| Sh (via AS) | TAS | Diameter | Subscriber data for triggered AS |
| ISC | TAS | SIP | Third-party REGISTER / AS invocation |
| Mw | UAG (P-CSCF) | SIP | Registration/session relay |
| Mg/Mj | MGCF/BGCF | SIP | PSTN interconnect routing |
| DNS/ENUM | DNS servers | DNS/ENUM | Address resolution, number translation |
| Rf | Billing/CDR system | Diameter | Offline charging |
| EIR | EIR node | Diameter | Equipment identity check |
| Ut | WSG/XCAP | XCAP | Service document access (indirect) |

## 5. Features (35 total)
S-CSCF authentication (Digest, IMS-AKA); registration (Path/Service-Route/P-Associated-URI, implicit registration sets, 3rd-party registration, NID); access-based & IMSI-based feature tags; BGCF/MGCF selection + force breakout; SIP OPTIONS heartbeat; Diameter link redundancy; ICSI support; S-CSCF local network domain table; offline charging; reg-event notification/subscription termination; ODI handling; instance-ID contact binding; emergency registration; I-CSCF IMRN call routing; platform scalability; 1:1 resilience; overload controls; software integrity checks; call trace; geo redundancy; EIR interface; full EMS (fault/config/accounting/perf/security).

## 6. Procedures (36 total)
Registration, de-registration (including NID), session setup/teardown, emergency call routing, BGCF/MGCF selection, geo-redundancy switchover/switchback, call trace activation, Diameter link failover, overload-control activation, backup/restore (MOP), hardware install/replacement (MOP), in-service patch upgrade (MOP), power on/off (MOP), security hardening (MOP).

## 7. KPIs (1,178 total)
| Category | Count |
|---|---|
| S-CSCF SIP Event Sub/Pub | 210 |
| S-CSCF SIP VoIP | 207 |
| I-CSCF/S-CSCF SIP (combined) | 235 |
| S-CSCF SIP Registration | 130 |
| S-CSCF SIP Messaging | 71 |
| S-CSCF HSS Diameter | 47 |
| S-CSCF Rf Diameter | 43 |
| Peak Transaction | 39 |
| I-CSCF HSS Diameter | 31 |
| AS SIP Registration/ESP | 25 |
| I-CSCF DNS / S-CSCF DNS | 30 |
| Latency (S-CSCF/I-CSCF) | 24 |
| System/Lower-level/Overload/Alarm Performance | 41 |
| (+ ENUM, Restoration, EIR-Diameter, AS SIP VoIP, CDR, Application — remainder) | ~95 |
*(full 1,178-row table in `IMS/dataset/CSCF_discovery.md`)*

## 8. Alarms (88 total: 36 CRITICAL, 33 MAJOR, 19 MINOR)
| Severity | Examples |
|---|---|
| CRITICAL | EID_CARD_OOS, EID_SHELF_NOT_INSV, EID_GEO_MATE_NOT_AVAILABLE, EID_DIAMETER_LINK_DOWN, EID_SQL_FAILED_MASTER, EID_SMPP_NODE_DOWN |
| MAJOR | EID_PROTECTION_OOS, EID_GEO_MATE_NOT_RESPONDING, EID_DIAMETER_SHUTDOWN_FORCEFUL, EID_LDAP_PEER_DOWN, EID_XCAP_CONN_DOWN |
| MINOR | EID_OVLD_CPU_EXCEEDS_THRESH1/2, EID_EMS_USER_LOGIN_ATTEMP, EID_SMPP_NODE_MIN_BIND_THRESHOLD |
Plus 55 INFO + 74 CLEAR events tracked separately. *(full named list in `IMS/dataset/CSCF_discovery.md`)*

## 9. Troubleshooting
- **Symptom:** Registrations failing intermittently → **check** `EID_DIAMETER_LINK_DOWN` (Cx to HSS) before suspecting CSCF itself.
- **Symptom:** Geo-redundant mate reports stale → **check** `EID_GEO_MATE_NOT_AVAILABLE`/`_RESPONDING` (DNS vs direct polling mode).
- **Symptom:** Third-party REGISTER never reaches AS → **check** downloaded iFC, trigger point, AS URI/availability, ISC trace (no single alarm covers this — requires trace correlation).
- **Symptom:** SMS-over-SIP-adjacent latency alerts → **check** `EID_SMS_*_LATENCY_EXCEED_THRESHOLD*` tiered thresholds (1=minor…3=critical).

## 10. Real Production Scenarios
1. "A request to an emergency number is handled as ordinary traffic — correlate P-CSCF emergency indication, SIP URI form, and CSCF route selection to find missing emergency indication or URI normalization." *(from IMS query corpus)*
2. "SIP Session-ID and Cx correlation identify different UUIDs — is this the documented Session-ID preference (AddSessionIdToCx) or a mismatch?" *(from IMS query corpus)*
3. "Cx errors continue after a communication alarm clears — could subscriber assignment still need correction?" *(from IMS query corpus)*

## 11. Interview Questions
1. (Beginner) What's the difference between I-CSCF and S-CSCF?
2. (Beginner) What does the Cx interface do?
3. (Intermediate) How does CSCF geo-redundancy detect a dead mate — what are the two polling modes?
4. (Intermediate) What triggers a third-party REGISTER to TAS over ISC?
5. (Advanced) Walk through what `EID_DIAMETER_LINK_DOWN` on Cx means operationally and your first 3 checks.
6. (Advanced) How does S-CSCF restoration work after a failure (SCSCF CSCF Restoration KPI category)?
7. (Expert) Design a dashboard: which 10 of the 1,178 KPIs would you alert on first for registration-path health?

## 12. Learning Path
Beginner: Overview + Cx/HSS interface → Intermediate: Registration/Session KPI categories + alarm severities → Advanced: Geo-redundancy and overload control features → Expert: End-to-end ISC/AS invocation troubleshooting using real query-corpus scenarios.

## 13. Dependency Mapping
| Depends On | Depended On By |
|---|---|
| HSS (Cx — auth/location) | TAS (ISC), UAG (Mw/SIP relay), WSG (indirect, via Ut/XCAP) |
| DNS/ENUM (routing) | — |

## 14. Knowledge Graph Relationships
```
(CSCF) -[COMMUNICATES_WITH {interface:"Cx Diameter"}]-> (HSS)
(TAS) -[COMMUNICATES_WITH {interface:"ISC"}]-> (CSCF)
(UAG) -[COMMUNICATES_WITH {interface:"SIP/Mw"}]-> (CSCF)
(CSCF) -[RAISES]-> (Alarm: EID_DIAMETER_LINK_DOWN)
(CSCF) -[DOCUMENTED_IN]-> (Mavenir_mOne_IMS_CSCF_Documentation_Package_6_1)
```
