---
# 1) id MUST already exist in content/taxonomy.yaml (the Explorer shows each node's id under its name)
id: ims.hss
domain: IMS                      # FOUNDATION | CMS | IMS | MCO | MDE | PACO | RAN
subdomain: HSS                   # write null for a domain page
tier: subdomain                  # domain | subdomain
verification_status: verified    # verified | verified-architecture-only | conceptual | draft
complexity: Advanced             # Beginner | Intermediate | Advanced | Expert
priority: High                   # Critical | High | Medium | Low
sme_owner: IMS core SME
source_docs:
  - "Exact title of the document you took these facts from"
# 2) Counts: a number, or null if you don't know. If the page is NOT "verified",
#    kpi_count and alarm_count MUST be null. A number here must match "(N total)" in the heading below.
kpi_count: null
alarm_count: null
feature_count: null
procedure_count: null
interface_count: null
tags: [diameter, cx, sh]
related_nodes: [ims.cscf, ims.tas]   # ids only, each must exist in taxonomy.yaml
last_verified: 2026-12-01
---

# IMS → HSS (Home Subscriber Server)

## 1. Overview
Two to four sentences: what it is and what job it does. Add a one-line analogy for beginners.

## 2. Architecture
What kind of node it is (VNF, CNF or microservice), where it sits in the network, and how it handles redundancy and scaling.

## 3. Components
| Component | Role |
|---|---|
| Example component | What it does |

## 4. Interfaces
| Interface | Peer | Protocol | Purpose |
|---|---|---|---|
| Cx | CSCF | Diameter | Example purpose |

## 5. Features
List the features from your source document.

## 6. Procedures
List the procedures, call flows or MOPs from your source document.

## 7. KPIs
Not available in current source documents.

## 8. Alarms
Not available in current source documents.

## 9. Troubleshooting
- **Symptom:** … → **check** …

## 10. Real Production Scenarios
1. Ticket-style scenario. *(illustrative — validate with SME)*

## 11. Interview Questions
1. (Beginner) …
2. (Intermediate) …
3. (Advanced) …

## 12. Learning Path
Beginner: … → Intermediate: … → Advanced: … → Expert: …

## 13. Dependency Mapping
| Depends On | Depended On By |
|---|---|
| … | … |

## 14. Knowledge Graph Relationships
```
(CSCF) -[COMMUNICATES_WITH {interface:"Cx Diameter"}]-> (HSS)
```
