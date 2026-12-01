# Telecom Knowledge Portal

A working build of the `KNOWLEDGE_PORTAL` blueprint: one 14-section content model rendered as four surfaces.

| Surface | Where | What it does |
|---|---|---|
| Learning Portal | `#/node/<id>` | Taxonomy nav, 14-section pages, trust banners, "mark as learned" |
| Documentation Explorer | `#/explore` | Faceted search over every node's front-matter plus full page text |
| Telecom Copilot | `#/ask` | BM25 retrieval over the RAG chunks with the grounding rules from blueprint 05 §4 (cite page and section, hedge on draft/conceptual, no KPI names for architecture-only NFs). Retrieval only; "Copy LLM prompt" packages the context for any model |
| Knowledge Graph | `#/graph` | Cytoscape graph coloured by `verification_status`, sized by KPI or feature count |

Also included: the Beginner→Expert roadmap (`#/roadmap`, progress saved in the browser), the rendered blueprint docs with their Mermaid diagrams (`#/blueprint`), and the validation-gate report (`#/report`).

## Run it

```bash
pip install -r requirements.txt
```

```bash
make serve          # builds site/data/ then serves http://localhost:8000
```

Container and Kubernetes:

```bash
make image          # tests + validation gate run inside the Docker build
```

```bash
make deploy         # kubectl apply -k k8s/   (set the image name in k8s/kustomization.yaml)
```

```bash
kubectl -n knowledge-portal port-forward svc/knowledge-portal 8080:80
```

## Layout

```
content/
  taxonomy.yaml      machine-readable taxonomy + SME map + roadmap levels (edit this, not the prose)
  kg_seed.yaml       seed edges from blueprint 04 §4
  pages/*.md         14-section pages (front-matter + body) — the single source of truth
  blueprint/*.md     the original design docs, rendered in the portal
pipeline/
  build.py           content/ -> site/data/  (portal.js, chunks.jsonl, graph.json, graph.cypher, build_report.json)
  tests/             unit tests for the pipeline and the validation gate
site/                static UI (no build step; vendored marked, mermaid, cytoscape)
deploy/nginx.conf    unprivileged nginx with CSP + /healthz
k8s/                 Namespace, Deployment (non-root, read-only FS), PDB, Service, Ingress, kustomization
```

## Adding a page

New to this? Follow [docs/GETTING_STARTED.md](docs/GETTING_STARTED.md) step by step. Blank template: `content/templates/PAGE_TEMPLATE.md`.

1. Write `content/pages/<NAME>.md` using the template (`#/doc/03_PAGE_TEMPLATE.md`), with an `id` that exists in `content/taxonomy.yaml`.
2. Run `make build`. The validation gate (blueprint 07 §3) fails the build when:
   - the front-matter breaks the schema or uses a bad enum value
   - any of the 14 sections is missing
   - a `related_nodes` entry is not in the taxonomy
   - a front-matter count disagrees with its section heading (`## 7. KPIs (165 total)`)
   - KPI or alarm counts appear on a page that isn't `verified`
3. The stub for that node becomes a full page. The Explorer, Copilot chunks and graph update with it.

## Outputs for downstream systems

- `site/data/chunks.jsonl`: one chunk per template section, sub-chunked above ~500 tokens. Each chunk inherits the page front-matter, per blueprint 05. Feed it to any embedder or vector DB.
- `site/data/graph.cypher`: `MERGE` statements for Neo4j/Memgraph (`cypher-shell < graph.cypher`).
- `site/data/copilot_system_prompt.txt`: the grounding prompt, including the list of architecture-only NFs.

## Not built (needs inputs this repo doesn't have)

- The other 69 node pages. The generation plan (blueprint 07) extracts them from `IMS/dataset/*_discovery.md`, `PACO/dataset/*_discovery.md` and `CMS/dataset/CMS_discovery.md`. Those files weren't in the upload. Writing the pages without them would mean inventing facts about real products, so those nodes render as clearly marked stubs.
- An LLM-backed Copilot and a vector DB. The chunks and prompt are ready for both.
