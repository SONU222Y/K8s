---
id: cms
domain: CMS
subdomain: null
tier: domain
verification_status: verified
complexity: Advanced
priority: High
sme_owner: Platform/NFV-ops team
source_docs:
  - "Mavenir Centralized Management System (mCMS) Documentation Package 9.0 — Product Description Guide"
  - "CMS9_HLD.docx"
  - "Users/Troubleshooting/CLI/Config-Updater/Action-API/Config-API Guides"
  - "Alarms and Events Reference Guide 9.0"
  - "NFV Troubleshooting Guide / NFV Platform Alarms and Events Reference Guide"
kpi_count: 0
alarm_count: 49
feature_count: 78
procedure_count: 111
interface_count: 26
tags: [fcaps, element-manager, netconf, yang, mtcil, lvn, fault-management, security-management]
related_nodes: [ims, paco, ran, mde.crdl]
last_verified: 2026-12-01
---

# CMS — Centralized Management System (Mavenir mCMS 9.0)

## 1. Overview
CMS is Mavenir's element-manager / FCAPS platform: it manages (not performs) fault, configuration, performance, accounting and security for every Mavenir VNF/PNF/CNF — TAS, SeGW, ePDG, UAG and others. It defines **zero KPIs of its own**; its job is to collect counters the managed NFs generate and forward them to Analytics (MSIS) or an OSS.

## 2. Architecture
Microservice-based web application (Netconf/Yang CM-FM-PM) running in the MTCIL (Mavenir Telecom Cloud Infrastructure Layer) architecture, with Logical Virtual Nodes (LVN), active-standby HA (local and geo-redundant with heartbeat), VES 7.1 collector northbound.

## 3. Components
| Subdomain | Role |
|---|---|
| Architecture | mCMS core, MTCIL, LVN, microservices, HA |
| Fault Management | Alarm collection, correlation (correlationId), suppression, X.733 severities, synthetic alarms |
| Configuration Management | YANG/Netconf config push, working-copy/snapshot (≤10 versions/VNF), Config Updater |
| Performance Management | TMM/perfmon counter collection, csv/hdr files, purge retention, Analytics/MSIS hand-off |
| Security Management | RBAC, SSSD LDAP (≤4 servers), RADIUS, key-based M2M, LI X1 |
| CLI | 23 operations: list/lock/load/commit/push/alarm-ack/ruleset |
| APIs | Action API (topology export), Configuration API (config CRUD over REST) |
| Troubleshooting | 15 mCMS + 18 NFV-platform procedures |

## 4. Interfaces (26 total)
| Interface | Peer | Purpose |
|---|---|---|
| VNF-CMS Netconf | Managed VNFs | CMS as Netconf client for CM/FM/PM |
| VNFM-CMS Netconf | VNFM | LCM (scale-in/out triggers) |
| LDAP/LDAPS | Active Directory | User auth |
| RADIUS | AAA server | User auth |
| X1 SOAP/HTTPS | LIMS | Lawful intercept |
| FM northbound | SNMP v2c/v3, REST | Alarm forwarding |
| PM northbound | rsync, REST, sFTP | Counter file delivery to Analytics/OSS |
| VES 7.1 collector | MTCIL | Fault/topology/LCM event streaming |
| Kafka/Zookeeper | MTCIL ↔ mCMS | Async eventing |

## 5. Features (78 total — representative sample)
Web UI with RBAC and YANG-generated screens; automated LCM on VNFM-triggered scale events; configuration store with version history; measurement store; active-standby HA; MTCIL fault/topology/config/event-replay integration; LVNs; Grafana dashboard; LI X1 with LI_ADMIN/LI_GUEST roles; rolling upgrade with pre-production/production catalogues; SNMP proxy aggregator; SSO to VNF GUIs; alarm correlation/suppression/regeneration; working-copy configuration management. *(full list in CMS/dataset/CMS_discovery.md)*

## 6. Procedures (111 total — representative sample)
15 mCMS troubleshooting (start/stop service, check module status, purge TMM data, debug rule engine/NETCONF/HA), 18 NFV troubleshooting (view/clear/acknowledge alarms, check Diameter/DNS/SIP/KPI status), 19 User Guide (push config, scale in/out, configure alarm destinations, LDAP/RADIUS, LI, cloud/VIM config), 23 CLI ops, 18 API ops (topology export, auth, etc.).

## 7. KPIs
CMS defines **0 KPIs** — it collects/forwards KPIs owned by the managed VNFs (see IMS/PACO pages). This is by design, not a documentation gap.

## 8. Alarms (49 total: 32 non-clear + 17 CLEAR)
| Severity | Count | Examples |
|---|---|---|
| CRITICAL | 13 | DbLinkDown, VnfmLinkDown, ConfdDown, TomcatDown, BackupFail |
| MAJOR | 13 | SwitchoverTriggered, ChargingIdPushFailed, NsdDeployFail, ImageOnboardFail |
| MINOR | 6 | UserLocked, trapDiskUsageExceeded, LITargetPushFailed |
| INFO/processing | 17 | AlarmResyncCompleted, NetconfModuleDown, KpiWriteFail, PerfmonParseFail |

## 9. Troubleshooting
- **Symptom:** VNF counters stop arriving at Analytics → **check:** `PerfmonParseFail`/`KpiWriteFail` alarms, then VNF-CMS Netconf session health.
- **Symptom:** Config push "did nothing" → **check:** working-copy vs active config version, `ConfigPushFail`/`ConfdDown` alarms.
- **Symptom:** Alarms stop appearing in UI but NF is clearly faulty → **check:** `VnfLinkDown`, Netconf module alarms (`NetconfModuleDown`), VES collector health.
- **Symptom:** Scale-out doesn't happen after VNFM trigger → **check:** `NsdDeployFail`, `ManualScaleOutFail`, VNFM-CMS Netconf link.

## 10. Real Production Scenarios
*(illustrative — validate with SME)*
1. "TAS counters haven't updated in Analytics for 2 hours — is this a CMS collection issue or a TAS issue?" → check `KpiWriteFail`/`PerfmonParseFail` on CMS before escalating to TAS team.
2. "A rolling upgrade is stuck between pre-production and production catalogue — what CMS state should I check?" → inspect NSD deployment status and `NsdDeployFail`/`ImageOnboardFail`.

## 11. Interview Questions
1. (Beginner) Why does CMS define 0 KPIs?
2. (Beginner) What's the difference between FM, CM, PM and Security Management in FCAPS?
3. (Intermediate) How does CMS correlate alarms from multiple VNFs (what field)?
4. (Intermediate) What's the purpose of the working-copy/snapshot config model?
5. (Advanced) Walk through what happens end-to-end when a managed VNF generates a counter file, from TMM to Analytics/MSIS.
6. (Expert) How would geo-redundant HA failover affect in-flight alarm correlation state?

## 12. Learning Path
Beginner: Architecture overview + what FCAPS means → Intermediate: Fault/Config/Performance Management modules → Advanced: Security Management (RBAC/LDAP/LI) + CLI/APIs → Expert: Troubleshooting procedures end-to-end across a real managed-VNF incident.

## 13. Dependency Mapping
| Depends On | Depended On By |
|---|---|
| Managed VNFs (source of counters/alarms) | IMS, PACO, RAN (all are FCAPS-managed by CMS) |

## 14. Knowledge Graph Relationships
```
(CMS) -[MANAGES]-> (IMS)
(CMS) -[MANAGES]-> (PACO)
(CMS) -[MANAGES]-> (RAN)
(CMS) -[COLLECTS_FROM]-> (CMS-managed VNFs)  // perf counters -> Analytics/MSIS
(CMS) -[DOCUMENTED_IN]-> (Mavenir_CMS_Product_Description_Guide_9_0)
```
