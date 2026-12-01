# Mavenir Telecom Knowledge Portal — Platform Design

Single source of truth feeding this design: [DOC_KNOWLEDGE_MAP.md](../DOC_KNOWLEDGE_MAP.md).

This folder is the **platform blueprint** for four surfaces built from one content model:

1. **Learning Portal** — human-readable domain/subdomain pages, Beginner→Expert roadmap.
2. **Documentation Explorer** — searchable, filterable index over the same pages + raw source PDFs.
3. **RAG Knowledge Base / Telecom Copilot** — the same pages chunked with metadata for retrieval-augmented generation.
4. **Knowledge Graph** — the same pages' Components/Interfaces/Dependencies turned into graph nodes and edges.

One content model (the **14-section page template**, [03_PAGE_TEMPLATE.md](03_PAGE_TEMPLATE.md)) drives all four — write it once per domain/subdomain, render it four ways.

## Why this isn't "70 fully-written encyclopedia pages"

The taxonomy below has **7 top domains and 64 subdomains**. Writing all 64 subdomains × 14 sections by hand in one pass would mean fabricating content (interview questions, production scenarios, troubleshooting narratives) for ~50 NFs that currently have **no discovery.md** depth to ground them in, which risks silently inventing facts about real telecom products. Instead this deliverable gives you:

- The full **taxonomy, schema, diagrams, tags, SME map and roadmap** (100% ready to use, domain-wide).
- **7 fully-worked example pages** — one deep example per top-level domain, built from the richest/most-representative source material already verified in this workspace ([pages/](pages/)).
- A **generation plan** ([07_GENERATION_PLAN.md](07_GENERATION_PLAN.md)) with the exact source→section mapping and a script spec so the remaining ~57 subdomain pages can be generated mechanically from `IMS/dataset/*_discovery.md`, `PACO/dataset/*_discovery.md`, and `*_queries.md` — the same files that already ground [DOC_KNOWLEDGE_MAP.md](../DOC_KNOWLEDGE_MAP.md).

## File map

| File | Purpose |
|---|---|
| [01_TAXONOMY.md](01_TAXONOMY.md) | Full domain taxonomy (incl. new FOUNDATION domain), tree + table form |
| [02_ARCHITECTURE.md](02_ARCHITECTURE.md) | Platform/system architecture for the 4 surfaces, tech stack, data flow |
| [03_PAGE_TEMPLATE.md](03_PAGE_TEMPLATE.md) | The reusable 14-section template (markdown skeleton + JSON Schema) |
| [04_KNOWLEDGE_GRAPH_SCHEMA.md](04_KNOWLEDGE_GRAPH_SCHEMA.md) | Node/edge types, property schema, Cypher examples, full relationship table |
| [05_RAG_METADATA_AND_SEARCH_TAGS.md](05_RAG_METADATA_AND_SEARCH_TAGS.md) | Front-matter schema, chunking rules, search tag taxonomy |
| [06_SME_OWNERSHIP_AND_ROADMAP.md](06_SME_OWNERSHIP_AND_ROADMAP.md) | SME ownership map + Beginner→Expert roadmap |
| [07_GENERATION_PLAN.md](07_GENERATION_PLAN.md) | How to mechanically generate the remaining ~57 subdomain pages |
| [08_MERMAID_DIAGRAMS.md](08_MERMAID_DIAGRAMS.md) | Navigation flowchart, per-domain flowcharts, KG visualization |
| [pages/FOUNDATION.md](pages/FOUNDATION.md) | Worked example — domain page |
| [pages/CMS.md](pages/CMS.md) | Worked example — domain page |
| [pages/IMS_CSCF.md](pages/IMS_CSCF.md) | Worked example — subdomain page (richest IMS data: 1,178 KPIs, 88 named alarms) |
| [pages/PACO_AMF.md](pages/PACO_AMF.md) | Worked example — subdomain page (165 KPIs, 27 named-category alarms) |
| [pages/MCO.md](pages/MCO.md) | Worked example — domain page, marked **[DRAFT]** |
| [pages/MDE.md](pages/MDE.md) | Worked example — domain page, marked **[DRAFT]** |
| [pages/RAN.md](pages/RAN.md) | Worked example — domain page |
