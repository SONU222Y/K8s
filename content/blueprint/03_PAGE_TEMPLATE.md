# 03 — The Reusable 14-Section Page Template

Use this exact skeleton for every Domain page and every Subdomain page. Domain pages roll up their subdomains in sections 3/4/13/14; subdomain pages go deep.

## Markdown skeleton

```markdown
---
# YAML front-matter — see 05_RAG_METADATA_AND_SEARCH_TAGS.md for full field list
id: <domain>.<subdomain-slug>
domain: <DOMAIN>
subdomain: <Subdomain Name>
tier: domain|subdomain
verification_status: verified|verified-architecture-only|conceptual|draft
complexity: Beginner|Intermediate|Advanced|Expert
priority: Critical|High|Medium|Low
sme_owner: <role>
source_docs: [<file1>, <file2>, ...]
kpi_count: <n|null>
alarm_count: <n|null>
feature_count: <n|null>
procedure_count: <n|null>
interface_count: <n|null>
tags: [<tag1>, <tag2>, ...]
related_nodes: [<id1>, <id2>, ...]
---

# <Domain/Subdomain Name>

## 1. Overview
2-4 sentences: what it is, what role it plays, one-line analogy for beginners.

## 2. Architecture
Node type (VNF/CNF/microservice), position in the network, redundancy model, scaling model.

## 3. Components
Table: Component | Role | Redundancy (from Microservice/Functional categories where available).

## 4. Interfaces
Table: Interface/Reference Point | Peer NF | Protocol | Purpose.

## 5. Features
Numbered list grouped by theme (from "Total Features" list in source doc).

## 6. Procedures
Numbered list (from "Total Procedures" list in source doc) — call flows / config / exec commands.

## 7. KPIs
Category | Count table + link to full counter list in source `*_discovery.md`.
If verification_status != verified: "Not available — source document has no counters/KPI guide."

## 8. Alarms
Severity | Count + example named alarms (only if verified).
If not verified: "Not available in current source documents."

## 9. Troubleshooting
3-5 common-failure patterns mapped to symptom → likely cause → first check, grounded in the alarm/KPI names above. Mark illustrative items clearly if not drawn from a documented failure tree.

## 10. Real Production Scenarios
2-3 ticket-style scenarios phrased like NOC/L2/L3 tickets, built from the query style already used in `*_queries.md` where it exists. Marked **(illustrative — validate with SME)** when synthesized rather than copied from a queries file.

## 11. Interview Questions
5-8 questions spanning Beginner→Expert, each answerable from sections 1-9 of this page (so the answer key is auditable).

## 12. Learning Path
Beginner → Intermediate → Advanced → Expert steps specific to this node, referencing sections above.

## 13. Dependency Mapping
Table: Depends On | Depended On By | Relationship (textual summary of section 14).

## 14. Knowledge Graph Relationships
Triples: `(this_node) -[RELATION]-> (other_node)` — machine-parseable, feeds the KG extractor directly.
```

## JSON Schema (for the generation pipeline / CMS validation)

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "KnowledgePortalPage",
  "type": "object",
  "required": ["id", "domain", "tier", "verification_status", "sections"],
  "properties": {
    "id": { "type": "string", "pattern": "^[a-z0-9.-]+$" },
    "domain": { "type": "string" },
    "subdomain": { "type": ["string", "null"] },
    "tier": { "enum": ["domain", "subdomain"] },
    "verification_status": { "enum": ["verified", "verified-architecture-only", "conceptual", "draft"] },
    "complexity": { "enum": ["Beginner", "Intermediate", "Advanced", "Expert"] },
    "priority": { "enum": ["Critical", "High", "Medium", "Low"] },
    "sme_owner": { "type": "string" },
    "source_docs": { "type": "array", "items": { "type": "string" } },
    "kpi_count": { "type": ["integer", "null"] },
    "alarm_count": { "type": ["integer", "null"] },
    "feature_count": { "type": ["integer", "null"] },
    "procedure_count": { "type": ["integer", "null"] },
    "interface_count": { "type": ["integer", "null"] },
    "tags": { "type": "array", "items": { "type": "string" } },
    "related_nodes": { "type": "array", "items": { "type": "string" } },
    "sections": {
      "type": "object",
      "required": ["overview","architecture","components","interfaces","features",
                   "procedures","kpis","alarms","troubleshooting",
                   "production_scenarios","interview_questions","learning_path",
                   "dependency_mapping","kg_relationships"],
      "properties": {
        "overview": { "type": "string" },
        "architecture": { "type": "string" },
        "components": { "type": "array" },
        "interfaces": { "type": "array" },
        "features": { "type": "array" },
        "procedures": { "type": "array" },
        "kpis": { "type": ["object", "null"] },
        "alarms": { "type": ["object", "null"] },
        "troubleshooting": { "type": "array" },
        "production_scenarios": { "type": "array" },
        "interview_questions": { "type": "array" },
        "learning_path": { "type": "array" },
        "dependency_mapping": { "type": "array" },
        "kg_relationships": {
          "type": "array",
          "items": {
            "type": "object",
            "required": ["subject", "predicate", "object"],
            "properties": {
              "subject": { "type": "string" },
              "predicate": { "type": "string" },
              "object": { "type": "string" }
            }
          }
        }
      }
    }
  }
}
```
