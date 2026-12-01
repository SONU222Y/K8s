# 05 — RAG Metadata & Search Tag Schema

## 1. Page front-matter (inherited by every chunk)

```yaml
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
  - "Mavenir AMF Product and Features Description and Configuration Guide (Release 26.2)"
kpi_count: 165
alarm_count: 27
feature_count: 70
procedure_count: 27
interface_count: 26
tags: [5g-core, control-plane, registration, mobility, n2, sbi, sctp, gnb]
related_nodes: [paco.5gcore.smf, paco.5gcore.ausf, paco.5gcore.nrf, paco.epc.mme]
last_verified: 2026-12-01
```

## 2. Chunk-level metadata (added at chunking time)

```yaml
chunk_id: paco.5gcore.amf#section-7-kpis
page_id: paco.5gcore.amf
section: kpis            # one of the 14 template section keys
section_title: "7. KPIs"
chunk_index: 0
token_estimate: 420
citable_source: "Mavenir AMF Product and Features Description and Configuration Guide (Release 26.2), §OAM Updates"
```

**Chunking rule:** chunk by template section, not by fixed token windows — sections 5-8 (Features/Procedures/KPIs/Alarms) are further sub-chunked by category/severity group when they exceed ~500 tokens (e.g. AMF's 165 KPIs across 9 categories → one chunk per category), so retrieval returns a coherent, citable unit instead of a mid-list cut.

## 3. Search tag taxonomy (facets for the Documentation Explorer)

| Facet | Example values |
|---|---|
| `domain` | CMS, IMS, MCO, MDE, PACO, RAN, FOUNDATION |
| `parent_group` | 5G Core, EPC, IMS-Core, IMS-Edge, Platform |
| `complexity` | Beginner, Intermediate, Advanced, Expert |
| `priority` | Critical, High, Medium, Low |
| `verification_status` | verified, verified-architecture-only, conceptual, draft |
| `protocol_tag` | SIP, Diameter, GTP, SBI/HTTP2, NAS, SCTP, IPsec/IKEv2, NETCONF, SMPP, Kafka |
| `interface_tag` | N1, N2, N4, N11, N26, Cx, Sh, Rf, Ro, S6a, Nsmf, Nudm, Namf, Nausf, SWm |
| `content_type` | overview, architecture, kpi, alarm, procedure, interview-question, scenario |
| `node_type` (KG cross-link) | NF, Platform, Gateway, Database |

## 4. RAG answer-grounding rule (for the Telecom Copilot system prompt)

```
When answering, cite the page id and section (e.g. "paco.5gcore.amf §7 KPIs") and the
source_docs field. If the retrieved chunk's verification_status is "draft" or
"conceptual", prefix the answer with: "Based on preliminary/unverified source material: ..."
Never state a KPI/alarm name that is not present in a retrieved chunk's kpis/alarms
section — if the user asks about a KPI for a verified-architecture-only NF
(SMF, UPF, UDM, UDR, UDSF, NRF, NSSF, PCF, SEPP, SCP, N3IWF, NEF, BSF, DNS, DRA, AAA, CCS),
respond that no KPI/counter guide exists in the current document set for that NF.
```
