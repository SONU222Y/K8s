# 06 — SME Ownership Map & Beginner → Expert Roadmap

## SME Ownership (extends Output 4 of DOC_KNOWLEDGE_MAP.md)

| Domain | Subdomain(s) | Priority | Complexity | SME/Owner |
|---|---|---|---|---|
| FOUNDATION | all 8 | Medium | Beginner | Training/Enablement team |
| CMS | Architecture/Fault/Config/Perf/Security Mgmt | High | Advanced | Platform/NFV-ops team |
| CMS | CLI / APIs / Troubleshooting | Medium | Intermediate | Platform/NFV-ops team |
| IMS | CSCF, TAS/CTAS, UAG | Critical | Expert | IMS core / edge SME |
| IMS | HSS, WSG, CDB, PeerVNFs | High | Advanced | IMS core SME |
| IMS | AGW, MRF, IMC | Medium | Intermediate–Advanced | IMS core / media SME |
| MCO | all 5 | High (extraction backlog) | Intermediate | Messaging/SMS SME — needs Phase-1 discovery pass |
| MDE | all 4 | Critical (biggest knowledge gap) | Advanced | Mediation/charging SME — needs Phase-1 discovery + final (non-draft) PD guide |
| PACO | AMF, SMF, UPF, MME | Critical | Expert | 5G Core / 4G EPC SME |
| PACO | AUSF, UDM, UDR, UDSF, NRF, NSSF, PCF, SEPP, SCP | High | Advanced | 5G Core SME |
| PACO | N3IWF, NEF, BSF, DNS, DRA, AAA, CCS | Medium | Intermediate | 5G Core SME |
| PACO | SeGW, ePDG | High | Advanced | Security gateway SME |
| PACO | Media Engine | Medium | Advanced | Media/NAT SME |
| PACO | ProvGW | Medium | Intermediate | Provisioning SME |
| PACO | CPC Architecture | Critical | Advanced | Solution architect |
| RAN | Architecture, O-RAN, NTN | High | Advanced | RAN SME |
| RAN | Procedures, Configuration & Lifecycle | High | Intermediate | RAN ops SME |
| RAN | Failure Trees | High | Intermediate | RAN L2/L3 support |
| RAN | Business View | Low | Beginner | Product/solutions team |

## Beginner → Expert Roadmap (portal navigation order)

```
Level 1  Foundation            Telecom Basics, Networking, Linux, Databases, Docker, Kubernetes, Cloud Native
Level 2  Troubleshooting Fund.  Generic fault-isolation method (applied later to every domain's §9)
Level 3  RAN Architecture       gNB/eNB, CU/DU/RU split, O-RAN
Level 4  RAN Operations         Procedures, Configuration & Lifecycle, Failure Trees
Level 5  RAN Business + NTN     NTN/NB-IoT, Business View
Level 6  EPC (4G Core)          MME
Level 7  5G Core Control Plane  AMF, AUSF, SMF, UDM/UDR/UDSF, NRF/NSSF/PCF/SEPP/SCP
Level 8  5G Core User Plane     UPF, SeGW, ePDG, Media Engine, ProvGW
Level 9  IMS Core               CSCF, HSS, CDB
Level 10 IMS Edge + Services    UAG, TAS/CTAS, WSG, AGW, MRF, PeerVNFs
Level 11 MCO (Messaging)        SMS Protocols, Routing & Lookup, Policy & Rules, Charging
Level 12 CMS (Platform Mgmt)    Fault/Config/Perf/Security Management across all NFs
Level 13 MDE (Mediation)        Media/Charging Engine, CRDL, ProvGW Integration, Kafka
Level 14 Cross-Domain Mastery   Dependency Mapping + Knowledge Graph traversal across all domains;
                                real production scenarios combining 2+ domains
```

Each level maps 1:1 to a `complexity` tag so the Portal can auto-generate "next recommended page" based on what the learner has completed.
