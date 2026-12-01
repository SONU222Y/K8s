# 08 — Mermaid Diagrams

## A. Top-level portal navigation

```mermaid
flowchart TD
    A[Mavenir Telecom Knowledge Portal]
    A --> F[FOUNDATION]
    A --> CMS[CMS]
    A --> IMS[IMS]
    A --> MCO[MCO - draft]
    A --> MDE[MDE - draft]
    A --> PACO[PACO]
    A --> RAN[RAN]

    F --> F1[Telecom Basics]
    F --> F2[Networking]
    F --> F3[Linux]
    F --> F4[Databases]
    F --> F5[Docker]
    F --> F6[Kubernetes]
    F --> F7[Cloud Native]
    F --> F8[Troubleshooting Fundamentals]

    CMS --> C1[Architecture]
    CMS --> C2[Fault Mgmt]
    CMS --> C3[Config Mgmt]
    CMS --> C4[Perf Mgmt]
    CMS --> C5[Security Mgmt]
    CMS --> C6[CLI]
    CMS --> C7[APIs]
    CMS --> C8[Troubleshooting]

    IMS --> I1[AGW]
    IMS --> I2[CDB]
    IMS --> I3[CSCF]
    IMS --> I4[HSS]
    IMS --> I5[IMC]
    IMS --> I6[MRF]
    IMS --> I7[PeerVNFs]
    IMS --> I8[TAS/CTAS]
    IMS --> I9[UAG]
    IMS --> I10[WSG]

    MCO --> M1[SMS Protocols]
    MCO --> M2[Routing & Lookup]
    MCO --> M3[Policy & Rules Engine]
    MCO --> M4[Charging]
    MCO --> M5[Platform]

    MDE --> D1[Media/Charging Engine]
    MDE --> D2[CRDL Data Layer]
    MDE --> D3[ProvGW Integration]
    MDE --> D4[Kafka Event Pipeline]

    PACO --> P0[EPC: MME]
    PACO --> P5G[5G Core: 19 NFs]
    PACO --> P1[SeGW]
    PACO --> P2[ePDG]
    PACO --> P3[Media Engine]
    PACO --> P4[ProvGW]
    PACO --> PA[CPC Architecture]

    RAN --> R1[Architecture]
    RAN --> R2[O-RAN]
    RAN --> R3[NTN]
    RAN --> R4[NR Solution]
    RAN --> R5[Installation & Deployment]
    RAN --> R6[Procedures]
    RAN --> R7[Configuration & Lifecycle]
    RAN --> R8[Failure Trees]
    RAN --> R9[Business View]
```

## B. PACO 5G Core internal flow (session establishment, simplified)

```mermaid
sequenceDiagram
    participant UE
    participant gNB
    participant AMF
    participant AUSF
    participant UDM
    participant SMF
    participant PCF
    participant UPF
    UE->>gNB: Registration Request
    gNB->>AMF: N2 (NGAP)
    AMF->>AUSF: Nausf_UEAuthentication
    AUSF->>UDM: Nudm (auth vectors)
    AUSF-->>AMF: Auth confirmed
    AMF->>SMF: Nsmf_PDUSession (N11)
    SMF->>PCF: Npcf (policy/QoS)
    SMF->>UPF: N4/PFCP (session rules)
    UPF-->>UE: User-plane data (N3/N6)
```

## C. IMS call/registration flow (simplified)

```mermaid
sequenceDiagram
    participant UE
    participant UAG as UAG (P-CSCF/SBC)
    participant CSCF as I/S-CSCF
    participant HSS
    participant TAS
    UE->>UAG: REGISTER (SIP)
    UAG->>CSCF: REGISTER (SIP relay)
    CSCF->>HSS: Cx (Diameter - user auth/location)
    HSS-->>CSCF: Auth vectors / S-CSCF assignment
    CSCF->>TAS: ISC (third-party REGISTER)
    TAS->>HSS: Sh (Diameter - subscriber data)
    TAS-->>CSCF: 200 OK
```

## D. Knowledge Graph visualization (legend + sample subgraph)

```mermaid
flowchart LR
    classDef verified fill:#8BC34A,color:#000
    classDef archOnly fill:#FFC107,color:#000
    classDef conceptual fill:#BDBDBD,color:#000
    classDef draft fill:#EF5350,color:#000

    AMF[AMF]:::verified
    SMF[SMF]:::archOnly
    UPF[UPF]:::archOnly
    AUSF[AUSF]:::verified
    UDM[UDM]:::archOnly
    MCO[MCO]:::draft
    MDE[MDE]:::draft
    RAN[RAN Architecture]:::conceptual

    AMF -- N11/Namf_Comm --> SMF
    SMF -- N4/PFCP --> UPF
    AMF -- Nausf --> AUSF
    AUSF -- Nudm --> UDM
    MCO -- SRI/MAP --> AMF
    RAN -- feeds_into --> AMF
```
