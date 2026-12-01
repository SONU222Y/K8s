# 04 — Knowledge Graph Schema

## 1. Node types

| Node Label | Description | Key Properties |
|---|---|---|
| `Domain` | Top-level area (CMS, IMS, MCO, MDE, PACO, RAN, FOUNDATION) | id, name, verification_status |
| `Subdomain` | NF/product/module under a domain (e.g. AMF, CSCF) | id, name, parent_domain, complexity, priority, sme_owner |
| `Component` | Microservice/functional block inside a subdomain (e.g. smf-pdusession) | id, name, parent_subdomain, redundancy_model |
| `Interface` | Named reference point/API (e.g. N2, Cx, Nsmf, SWm) | id, name, protocol, standard_ref |
| `Feature` | A documented capability | id, name, parent_subdomain |
| `Procedure` | A documented call flow / config / exec command | id, name, parent_subdomain, type (call-flow|config|exec) |
| `KPI` | A documented counter | id, name, category, parent_subdomain |
| `Alarm` | A documented alarm/event | id, name, severity, parent_subdomain |
| `Document` | Source PDF/DOCX | id, path, title, version |

## 2. Edge types

| Edge | From → To | Meaning |
|---|---|---|
| `CONTAINS` | Domain→Subdomain, Subdomain→Component | Structural hierarchy |
| `EXPOSES` | Subdomain/Component→Interface | This node offers/consumes this interface |
| `HAS_FEATURE` | Subdomain→Feature | — |
| `HAS_PROCEDURE` | Subdomain→Procedure | — |
| `MEASURED_BY` | Subdomain→KPI | — |
| `RAISES` | Subdomain→Alarm | — |
| `DOCUMENTED_IN` | any node→Document | Traceability / citation |
| `COMMUNICATES_WITH` | Subdomain→Subdomain | Runtime signalling relationship (carries interface name as edge property) |
| `DEPENDS_ON` | Subdomain→Subdomain | Functional dependency (e.g. AUSF depends on UDM for auth vectors) |
| `USES` | Subdomain→Subdomain | Uses another NF's service without strict dependency |
| `ROUTES_THROUGH` | Subdomain→Subdomain | SBI message routed via SCP/SEPP |
| `MANAGES` | CMS Subdomain→Domain | FCAPS management relationship |
| `SPECIALIZES` | Subdomain→Subdomain | e.g. O-RAN specializes RAN Architecture |
| `EXTENDS` | Subdomain→Subdomain | e.g. NTN extends RAN Architecture |

## 3. Property schema (Cypher node creation examples)

```cypher
CREATE (amf:Subdomain {
  id: 'paco.5gcore.amf',
  name: 'AMF',
  parent_domain: 'PACO',
  parent_group: '5G Core',
  complexity: 'Expert',
  priority: 'Critical',
  sme_owner: '5G Core SME',
  verification_status: 'verified',
  kpi_count: 165,
  alarm_count: 27,
  feature_count: 70,
  procedure_count: 27,
  interface_count: 26
});

CREATE (smf:Subdomain {id:'paco.5gcore.smf', name:'SMF', parent_domain:'PACO', parent_group:'5G Core',
  complexity:'Expert', priority:'Critical', verification_status:'verified-architecture-only',
  kpi_count: null, alarm_count: null, feature_count: 45, procedure_count: 14, interface_count: 5});

MATCH (amf:Subdomain {id:'paco.5gcore.amf'}), (smf:Subdomain {id:'paco.5gcore.smf'})
CREATE (amf)-[:COMMUNICATES_WITH {interface:'N11 / Namf_Comm'}]->(smf);

MATCH (smf:Subdomain {id:'paco.5gcore.smf'}), (upf:Subdomain {id:'paco.5gcore.upf'})
CREATE (smf)-[:USES {interface:'N4 / PFCP'}]->(upf);
```

## 4. Full relationship table (seed data for the graph)

| Subject | Predicate | Object | Interface/Note |
|---|---|---|---|
| PACO | CONTAINS | AMF, SMF, UPF, AUSF, UDM, UDR, UDSF, NRF, NSSF, PCF, SCP, SEPP, N3IWF, NEF, BSF, DNS, DRA, AAA, CCS, MME, SeGW, ePDG, Media Engine, ProvGW | structural |
| AMF | COMMUNICATES_WITH | SMF | N11 / Namf_Comm |
| SMF | USES | UPF | N4 / PFCP |
| AMF | COMMUNICATES_WITH | AUSF | Nausf — authentication |
| AUSF | DEPENDS_ON | UDM | Nudm — auth vectors |
| AUSF | USES | UDSF | context storage |
| SMF | DEPENDS_ON | UDM | subscription data |
| SMF | DEPENDS_ON | PCF | policy/QoS rules |
| PCF | DEPENDS_ON | BSF | binding lookup |
| AMF | DEPENDS_ON | NRF | NF discovery |
| any-5GC-NF | ROUTES_THROUGH | SCP | SBI message routing |
| any-5GC-NF | ROUTES_THROUGH | SEPP | inter-PLMN roaming security (N32) |
| ePDG | DEPENDS_ON | SeGW | IPsec tunnel termination |
| ePDG | COMMUNICATES_WITH | SMF | S2b — VoWiFi PDN |
| MME | COMMUNICATES_WITH | HSS (IMS) | S6a Diameter |
| MME | COMMUNICATES_WITH | SMF | N26 — 4G/5G mobility handover |
| CSCF | COMMUNICATES_WITH | HSS (IMS) | Cx Diameter |
| TAS | COMMUNICATES_WITH | CSCF | ISC interface |
| TAS | COMMUNICATES_WITH | HSS (IMS) | Sh Diameter |
| TAS | DEPENDS_ON | UDR (PACO) | Unified Data Repository lookups |
| UAG | COMMUNICATES_WITH | CSCF | SIP relay, P-CSCF role |
| UAG | USES | TAS | SCC/SRVCC access transfer |
| WSG | DEPENDS_ON | CDB | subscriber provisioning data |
| WSG | DEPENDS_ON | HSS (IMS) | HSS provisioning interface |
| WSG | DEPENDS_ON | TAS | service document access |
| AGW | DEPENDS_ON | CDB | BSF/GBA key bootstrapping |
| MCO | COMMUNICATES_WITH | MME/HSS equivalents | SRI/MAP to HLR for MT-SMS |
| MCO | COMMUNICATES_WITH | CCS (PACO) | charging — CCR/CDR/SDR |
| MDE | DEPENDS_ON | ProvGW | provisioning event hand-off |
| MDE | USES | CRDL Data Layer | Couchbase persistence, shared with UDR |
| CMS | MANAGES | IMS, PACO, RAN | FCAPS (fault/config/perf/security) |
| CMS | DOCUMENTED_IN | Mavenir_CMS_Product_Description_Guide_9_0 | — |
| RAN | FEEDS_INTO | PACO | radio-side attach/registration triggers core procedures |
| O-RAN | SPECIALIZES | RAN Architecture | open-interface variant of CU/DU/RU split |
| NTN | EXTENDS | RAN Architecture | satellite/NB-IoT access |

## 5. Visualization note

Render Subdomain nodes sized by `kpi_count` (or `feature_count` when KPIs are null) and colored by `verification_status` (green=verified, amber=verified-architecture-only, grey=conceptual, red=draft) — this gives reviewers an instant "how trustworthy is this node" signal in the graph UI.
