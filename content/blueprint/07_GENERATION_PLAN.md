# 07 — Generation Plan for the Remaining ~57 Subdomain Pages

The 7 pages in [pages/](pages/) are hand-built worked examples. The remaining subdomains (9 more IMS subdomains minus CSCF already done = 9; 4 MCO minus SMS Protocols = 4; 3 MDE minus CRDL = 3; 23 PACO minus AMF = 23; 8 RAN minus RAN overview = 8; 7 FOUNDATION sub-areas; 7 CMS subdomains) should be generated **mechanically** by a script, not re-typed by hand — this keeps the 4 downstream surfaces (Portal/Explorer/RAG/KG) consistent and makes re-generation trivial whenever a `*_discovery.md` is updated.

## 1. Section ↔ source mapping

| Template section | Source file | Extraction rule |
|---|---|---|
| front-matter `kpi_count`/`alarm_count`/`feature_count`/`procedure_count`/`interface_count` | `*_discovery.md` "STEP 1C — SUMMARY REPORT" block | Regex `^Total (KPIs\|Alarms\|Features\|Procedures\|Interfaces):` |
| `source_docs` | `*_discovery.md` line 3 (`Source: ...`) | Split on `.` / `,` to list each named guide |
| 3. Components | `*_discovery.md` "Microservice"/"Functional" category rows in STEP 1B, or PACO HLD "Microservice" subsection | Group by category label |
| 4. Interfaces | `*_discovery.md` "Interface" category rows / 1C "Total Interfaces" parenthetical list | — |
| 5. Features | `*_discovery.md` "Total Features: N (...)" list or numbered feature list under STEP 1B | — |
| 6. Procedures | `*_discovery.md` "Total Procedures: N (...)" list | — |
| 7. KPIs | `*_discovery.md` "Per category: X n, Y n..." line + full numbered KPI table | Roll up by category for the page; link to full file for drill-down |
| 8. Alarms | `*_discovery.md` "Total Alarms: N (CRITICAL x, MAJOR y, MINOR z)" + named list where present | If absent → "Not available" |
| 9. Troubleshooting | Derive from alarm names (symptom = alarm meaning, first check = the interface/component it's tagged to) + `LEARNINGS` failure trees for RAN | Mark `(derived)` if not copied from an explicit troubleshooting guide |
| 10. Production Scenarios | `*_queries.md` "Troubleshooting"/"Investigation"/"Root Cause Analysis" sections where they exist (IMS/PACO/CMS already have these generated) | Pick 2-3 representative queries verbatim, rephrased as scenarios |
| 11. Interview Questions | Synthesize from Features/Procedures/KPIs lists, leveled by `complexity` | Always mark `(generated — validate with SME)` |
| 12. Learning Path | Fixed per-domain template from [06_SME_OWNERSHIP_AND_ROADMAP.md](06_SME_OWNERSHIP_AND_ROADMAP.md), parameterized with this subdomain's name | — |
| 13/14. Dependency Mapping / KG Relationships | Lookup rows for this subdomain in the relationship table in [04_KNOWLEDGE_GRAPH_SCHEMA.md](04_KNOWLEDGE_GRAPH_SCHEMA.md) | — |

## 2. Script spec (pseudo-code)

```python
# generate_pages.py
for discovery_file in glob("IMS/dataset/*_discovery.md") + glob("PACO/dataset/*_discovery.md") + ["CMS/dataset/CMS_discovery.md"]:
    nf = parse_nf_name(discovery_file)
    facts = extract_1c_summary(discovery_file)       # KPIs/Alarms/Features/Procedures/Interfaces totals + named lists
    categories = extract_per_category_line(discovery_file)
    source_docs = extract_source_line(discovery_file)
    queries_file = sibling_queries_md(discovery_file)  # may not exist (RAN, MCO, MDE)
    scenarios = extract_queries_sections(queries_file, ["Troubleshooting", "Investigation", "Root Cause Analysis"]) if queries_file else []
    kg_rows = lookup_kg_table(nf)                      # from 04_KNOWLEDGE_GRAPH_SCHEMA.md relationship table
    taxonomy_row = lookup_taxonomy(nf)                 # from 01_TAXONOMY.md

    page = render_template("03_PAGE_TEMPLATE.md",
        facts=facts, categories=categories, source_docs=source_docs,
        scenarios=scenarios, kg_rows=kg_rows, taxonomy=taxonomy_row,
        verification_status="verified" if facts.kpi_count is not None else "verified-architecture-only")

    write(f"pages/{taxonomy_row.domain}_{nf}.md", page)
```

For **MCO** and **MDE** (no `discovery.md`), run the same Phase‑1 discovery process documented in `ran_rules.md`'s pattern (source paragraph + per-category KPI inventory + features/procedures/interfaces) against `DOC/MCO/MCO_R3.0-08.08_PD_B13 1.pdf` and the MDE draft guide **first**, producing `MCO/dataset/MCO_discovery.md` and `MDE/dataset/MDE_discovery.md` — then the same script above picks them up with zero changes. For **RAN**, likewise run Phase‑1 discovery against the 7 `DOC/RAN /*.pdf` files to produce `RAN/dataset/*_discovery.md` per subdomain (Architecture, O-RAN, NTN, NR Solution, Installation & Deployment) before generating pages; Procedures/Configuration & Lifecycle/Failure Trees/Business View subdomains should instead extract directly from `LEARNINGS/03-06` since that's their actual source.

## 3. Validation gate before publishing a generated page

1. JSON-Schema-validate the page's front-matter against [03_PAGE_TEMPLATE.md](03_PAGE_TEMPLATE.md)'s schema.
2. Assert `kpi_count`/`alarm_count`/etc. in front-matter match the counts actually listed in sections 5-8 (prevents drift between summary and detail).
3. Assert every `related_nodes` id exists in the taxonomy.
4. Flag any page where `verification_status != verified` for a human SME review pass before it's marked searchable/indexable in the RAG store.
