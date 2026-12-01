---
id: foundation
domain: FOUNDATION
subdomain: null
tier: domain
verification_status: conceptual
complexity: Beginner
priority: Medium
sme_owner: Training/Enablement team
source_docs: ["LEARNINGS/01_FOUNDATIONS_Part1.md", "LEARNINGS/02_FOUNDATIONS_Part2.md"]
kpi_count: null
alarm_count: null
feature_count: null
procedure_count: null
interface_count: null
tags: [2g, 3g, 4g, 5g, sip, diameter, gtp, nas, linux, kubernetes, docker]
related_nodes: [ran, paco.epc.mme, ims.cscf]
last_verified: 2026-12-01
---

# FOUNDATION

## 1. Overview
The prerequisite layer beneath every Mavenir product domain: how a mobile network works end to end, the generations (2G→5G), the protocols telecom nodes speak, and the generic infrastructure (Linux/Docker/Kubernetes/databases) every Mavenir VNF/CNF runs on. Not sourced from `DOC/` — sourced from the existing personal study notes already written in `LEARNINGS/01-02`.

## 2. Architecture
Conceptually spans two layers: (a) the telecom reference architecture (RAN → core network → IMS → services) and (b) the cloud-native infrastructure stack that every later Mavenir NF is deployed on (Linux hosts → Docker/containerd → Kubernetes → NF pods, with databases like Couchbase/MySQL/MariaDB underneath).

## 3. Components
| Component | Role |
|---|---|
| Telecom Basics | Core concepts: subscriber, network, generations |
| Networking | IP, routing, DNS — prerequisite for every interface section in later domains |
| Linux | Host OS skills (processes, services, logs) used in every Troubleshooting section |
| Databases | Relational/NoSQL concepts underlying CDB, CRDL, HSS, UDR |
| Docker | Containerization — unit of deployment for CNFs |
| Kubernetes | Orchestration — pod lifecycle referenced throughout AMF/SMF/AUSF "Performance" KPI categories |
| Cloud Native | SBA, microservices, CI/CD — architecture pattern of all 5G Core NFs |
| Troubleshooting Fundamentals | Generic symptom→cause→check method reused in every domain's §9 |

## 4. Interfaces
Not applicable at this conceptual layer — interfaces are introduced per-protocol in F5 (`LEARNINGS/02_FOUNDATIONS_Part2.md`): SIP, Diameter, GTP, NAS, SCTP.

## 5. Features
1. Mobile generations 2G–5G compared (F2)
2. Network-in-one-diagram mental model (F1)
3. Protocols and interfaces primer: SIP, Diameter, GTP, NAS (F5)
4. Four everyday procedures mapped to documents: attach, registration, session setup, handover (F6)

## 6. Procedures
Not product procedures — these are *learning* procedures: work through F1→F7 in `LEARNINGS/01-02`, complete quizzes F5/F6 before advancing to RAN.

## 7. KPIs
Not available — FOUNDATION is conceptual, not a product with counters.

## 8. Alarms
Not available.

## 9. Troubleshooting
Generic method taught here and reused everywhere downstream: (1) identify the symptom in operator language, (2) map it to a named counter/alarm, (3) identify the owning NF/interface, (4) check peer health before assuming local fault, (5) correlate with a time window (before/after, WoW, busy-hour).

## 10. Real Production Scenarios
*(illustrative — validate with SME)*
1. A new engineer is asked "why did the call fail?" — walk the F6 four-procedure map to identify which procedure (attach/registration/session/handover) owns the failure point before touching any single domain's docs.

## 11. Interview Questions
1. (Beginner) What are the five generations of mobile network and one key difference between 4G and 5G?
2. (Beginner) What does SIP do versus what Diameter does?
3. (Intermediate) Why does Kubernetes matter for a 5G Core NF's "Performance" KPI category (pod scale-in/out)?
4. (Intermediate) Name the four everyday procedures F6 maps to documents, and one document type for each.
5. (Advanced) How would you use the generic troubleshooting method (§9) to triage an unfamiliar NF you've never seen before?

## 12. Learning Path
Beginner: F1-F2 (big picture, generations) → Intermediate: F5 (protocols) → Advanced: F6 (procedures mapped to real docs) → Expert: apply §9's method to a real RAN/PACO/IMS ticket before moving to Level 3 of the roadmap.

## 13. Dependency Mapping
| Depends On | Depended On By |
|---|---|
| — (root of the roadmap) | RAN, PACO, IMS, MCO, MDE, CMS (all assume this knowledge) |

## 14. Knowledge Graph Relationships
```
(FOUNDATION) -[PREREQUISITE_OF]-> (RAN)
(FOUNDATION) -[PREREQUISITE_OF]-> (PACO)
(FOUNDATION) -[PREREQUISITE_OF]-> (IMS)
(FOUNDATION) -[PREREQUISITE_OF]-> (CMS)
```
