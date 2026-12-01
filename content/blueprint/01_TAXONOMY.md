# 01 — Domain Taxonomy

Adds **FOUNDATION** (prerequisite layer, not from `DOC/`, sourced from `LEARNINGS/01-02`) to the 6 DOC-grounded domains in [DOC_KNOWLEDGE_MAP.md](../DOC_KNOWLEDGE_MAP.md). This is the taxonomy used verbatim as the portal's left-nav / graph top level.

```
MAVENIR TELECOM KNOWLEDGE PORTAL
│
├── FOUNDATION
│   ├── Telecom Basics
│   ├── Networking
│   ├── Linux
│   ├── Databases
│   ├── Docker
│   ├── Kubernetes
│   ├── Cloud Native
│   └── Troubleshooting Fundamentals
│
├── CMS
│   ├── Architecture
│   ├── Fault Management
│   ├── Configuration Management
│   ├── Performance Management
│   ├── Security Management
│   ├── CLI
│   ├── APIs
│   └── Troubleshooting
│
├── IMS
│   ├── AGW
│   ├── CDB
│   ├── CSCF
│   ├── HSS
│   ├── IMC
│   ├── MRF
│   ├── PeerVNFs
│   ├── TAS / CTAS
│   ├── UAG
│   └── WSG
│
├── MCO  [DRAFT]
│   ├── SMS Protocols
│   ├── Routing & Lookup
│   ├── Policy & Rules Engine
│   ├── Charging
│   └── Platform
│
├── MDE  [DRAFT]
│   ├── Media/Charging Engine
│   ├── CRDL Data Layer
│   ├── ProvGW Integration
│   └── Kafka Event Pipeline
│
├── PACO
│   ├── EPC
│   │   └── MME
│   ├── 5G Core
│   │   ├── AMF
│   │   ├── AUSF
│   │   ├── SMF
│   │   ├── UPF
│   │   ├── UDM
│   │   ├── UDR
│   │   ├── UDSF
│   │   ├── NRF
│   │   ├── NSSF
│   │   ├── PCF
│   │   ├── SCP
│   │   ├── SEPP
│   │   ├── N3IWF
│   │   ├── NEF
│   │   ├── BSF
│   │   ├── DNS
│   │   ├── DRA
│   │   ├── AAA
│   │   └── CCS
│   ├── SeGW
│   ├── ePDG
│   ├── Media Engine
│   ├── ProvGW
│   └── CPC Architecture
│
└── RAN
    ├── Architecture
    ├── O-RAN
    ├── NTN
    ├── NR Solution
    ├── Installation & Deployment
    ├── Procedures
    ├── Configuration & Lifecycle
    ├── Failure Trees
    └── Business View
```

## Taxonomy table (machine-readable shape)

| id | domain | subdomain | parent_group | tier | source_status |
|---|---|---|---|---|---|
| foundation | FOUNDATION | — | — | domain | not in DOC (LEARNINGS 01-02) |
| foundation.telecom-basics | FOUNDATION | Telecom Basics | — | subdomain | not in DOC |
| foundation.networking | FOUNDATION | Networking | — | subdomain | not in DOC |
| foundation.linux | FOUNDATION | Linux | — | subdomain | not in DOC |
| foundation.databases | FOUNDATION | Databases | — | subdomain | not in DOC |
| foundation.docker | FOUNDATION | Docker | — | subdomain | not in DOC |
| foundation.kubernetes | FOUNDATION | Kubernetes | — | subdomain | not in DOC |
| foundation.cloud-native | FOUNDATION | Cloud Native | — | subdomain | not in DOC |
| foundation.troubleshooting-fundamentals | FOUNDATION | Troubleshooting Fundamentals | — | subdomain | not in DOC |
| cms | CMS | — | — | domain | verified (CMS_discovery.md) |
| cms.architecture … cms.troubleshooting | CMS | 8 subdomains (see tree) | — | subdomain | verified |
| ims | IMS | — | — | domain | verified |
| ims.agw / cdb / cscf / hss / imc / mrf / peervnfs / tas / uag / wsg | IMS | 10 subdomains | — | subdomain | verified (`IMS/dataset/*_discovery.md`) |
| mco | MCO | — | — | domain | **draft** |
| mco.sms-protocols / routing-lookup / policy-rules / charging / platform | MCO | 5 subdomains | — | subdomain | draft (reconstructed from `Testing/mco_routing/`) |
| mde | MDE | — | — | domain | **draft** |
| mde.media-charging / crdl / provgw-integration / kafka | MDE | 4 subdomains | — | subdomain | draft (reconstructed from `Testing/mde_analysis/`) |
| paco | PACO | — | — | domain | verified |
| paco.epc.mme | PACO | MME | EPC | subdomain | verified |
| paco.5gcore.amf … ccs | PACO | 19 subdomains | 5G Core | subdomain | verified (10 w/ counters, 17 w/ HLD-only features/procedures — see note) |
| paco.segw / epdg / media-engine / provgw | PACO | 4 subdomains | — | subdomain | verified |
| paco.cpc-architecture | PACO | CPC Architecture | — | subdomain | verified (umbrella HLD) |
| ran | RAN | — | — | domain | verified (conceptual, LEARNINGS 03-06) |
| ran.architecture / o-ran / ntn / nr-solution / installation-deployment / procedures / config-lifecycle / failure-trees / business-view | RAN | 9 subdomains | — | subdomain | verified conceptually, no counter-level dataset yet |

**Counts:** 7 domains, 64 subdomains (8 FOUNDATION + 8 CMS + 10 IMS + 5 MCO + 4 MDE + 19+6=25 PACO + 9 RAN... see per-domain breakdown: PACO = 1 MME + 19 5G-Core NFs + SeGW + ePDG + MediaEngine + ProvGW + CPC Architecture = 24).
