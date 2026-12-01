# 02 — Platform Architecture

## 1. One content model, four surfaces

```mermaid
flowchart LR
    SRC[("DOC/**\nPDFs, PPTs, Word, Excel")] --> EXT[Phase-1 Discovery\nextraction scripts\n(IMS/PACO/CMS dataset/tools)]
    EXT --> MD[("*_discovery.md / *_queries.md\n(per-subdomain, grounded facts)")]
    MD --> PAGE[14-Section Page\n(Markdown + YAML front-matter)]
    PAGE --> PORTAL[Learning Portal\n(static site / docs-as-code)]
    PAGE --> EXPLORER[Documentation Explorer\n(search + filter UI)]
    PAGE --> CHUNK[RAG Chunker]
    CHUNK --> VDB[(Vector DB\nembeddings + metadata)]
    VDB --> COPILOT[Telecom Copilot\n(RAG-grounded chat)]
    PAGE --> KGBUILD[KG Extractor\n(Components/Interfaces/Deps sections)]
    KGBUILD --> GRAPH[(Graph DB\nNeo4j/Memgraph)]
    GRAPH --> KGVIZ[Knowledge Graph\nVisualization]
```

**Key design decision:** the page is the single artifact. The Portal renders it as a doc page, the Explorer indexes its front-matter for faceted search, the RAG chunker splits it into retrieval units with inherited metadata, and the KG extractor turns its "Components / Interfaces / Dependency Mapping / Knowledge Graph Relationships" sections directly into graph triples. No content is written twice.

## 2. Suggested tech stack (reference implementation, swappable)

| Layer | Component | Notes |
|---|---|---|
| Content source of truth | Markdown + YAML front-matter files in this repo | Already the format of `DOC_KNOWLEDGE_MAP.md` and `*_discovery.md` — no migration needed |
| Static Learning Portal | Docusaurus / MkDocs Material | Both support versioned docs, search, Mermaid rendering, sidebar from taxonomy |
| Documentation Explorer | Same site + Algolia/Meilisearch index built from front-matter facets (domain, subdomain, complexity, priority, tags) | Facets come straight from [05_RAG_METADATA_AND_SEARCH_TAGS.md](05_RAG_METADATA_AND_SEARCH_TAGS.md) |
| RAG Knowledge Base | Chunker (per-section, ~300-500 tokens) → embeddings → vector DB (pgvector / Qdrant / Weaviate) | Chunk-level metadata = page front-matter + section name, see schema below |
| Telecom Copilot | LLM + retrieval over vector DB, system prompt constrained to cite `source_docs` | Reuses the exact citation fields already in `*_discovery.md` ("Source: ...") |
| Knowledge Graph | Neo4j/Memgraph, loaded from the KG Schema in [04_KNOWLEDGE_GRAPH_SCHEMA.md](04_KNOWLEDGE_GRAPH_SCHEMA.md) | Nodes/edges generated from page sections 3,4,13,14 |
| Build pipeline | Script per [07_GENERATION_PLAN.md](07_GENERATION_PLAN.md) | Regenerates pages when a `*_discovery.md` changes — keeps all 4 surfaces in sync |

## 3. Page lifecycle / verification states

Every page carries a `verification_status` (see metadata schema) so the Portal/Copilot can visually flag confidence:

- `verified` — built from a dedicated Phase-1 `*_discovery.md` with real counter/alarm/feature counts (IMS, most of PACO, CMS).
- `verified-architecture-only` — built from the 1&1 CPC HLD only; features/procedures are real, KPIs/alarms are **not available** because the source isn't a counters guide (17 PACO 5G-Core NFs: SMF, UPF, UDM, UDR, UDSF, NRF, NSSF, PCF, SEPP, SCP, N3IWF, NEF, BSF, DNS, DRA, AAA, CCS).
- `conceptual` — built from personal-study notes, not a counter-level PDF pass (RAN, FOUNDATION).
- `draft` — reconstructed from router-training classifier code, not a formal discovery pass (MCO, MDE). Must not be presented to end users as fully verified; Copilot should hedge answers sourced from these pages.

## 4. Why this avoids hallucination risk

Sections 7 (KPIs) and 8 (Alarms) are **only populated with real names when the source is `verified`**. For `verified-architecture-only` / `conceptual` / `draft` pages, those sections explicitly say "not available in current source documents" rather than inventing counter names — this is enforced by the template in [03_PAGE_TEMPLATE.md](03_PAGE_TEMPLATE.md).
