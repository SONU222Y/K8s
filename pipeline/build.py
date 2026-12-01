#!/usr/bin/env python3
"""Build the Telecom Knowledge Portal.

Reads   content/taxonomy.yaml, content/kg_seed.yaml, content/pages/*.md, content/blueprint/*.md
Writes  site/data/portal.js          everything the web UI needs (window.PORTAL = {...})
        site/data/graph.json         knowledge-graph nodes + edges
        site/data/graph.cypher       the same graph as Neo4j/Memgraph MERGE statements
        site/data/chunks.jsonl       RAG chunks with inherited metadata (05_RAG_METADATA...)
        site/data/build_report.json  validation-gate results (07_GENERATION_PLAN §3)
        site/data/copilot_system_prompt.txt

One content model, four surfaces: every page is parsed once and rendered into the
Learning Portal, the Explorer index, the RAG chunks and the graph.

Exit status is 1 when the validation gate finds errors (use --allow-errors to publish anyway).
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import math
import re
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent

SECTION_KEYS = [
    "overview", "architecture", "components", "interfaces", "features",
    "procedures", "kpis", "alarms", "troubleshooting", "production_scenarios",
    "interview_questions", "learning_path", "dependency_mapping", "kg_relationships",
]
CONTENT_TYPE = {
    "overview": "overview", "architecture": "architecture", "components": "architecture",
    "interfaces": "architecture", "features": "feature", "procedures": "procedure",
    "kpis": "kpi", "alarms": "alarm", "troubleshooting": "troubleshooting",
    "production_scenarios": "scenario", "interview_questions": "interview-question",
    "learning_path": "learning-path", "dependency_mapping": "relationships",
    "kg_relationships": "relationships",
}
# Edge types defined in 04_KNOWLEDGE_GRAPH_SCHEMA.md §2.
SCHEMA_EDGE_TYPES = {
    "CONTAINS", "EXPOSES", "HAS_FEATURE", "HAS_PROCEDURE", "MEASURED_BY", "RAISES",
    "DOCUMENTED_IN", "COMMUNICATES_WITH", "DEPENDS_ON", "USES", "ROUTES_THROUGH",
    "MANAGES", "SPECIALIZES", "EXTENDS",
}
STATUSES = ["verified", "verified-architecture-only", "conceptual", "draft"]
COMPLEXITIES = ["Beginner", "Intermediate", "Advanced", "Expert"]
PRIORITIES = ["Critical", "High", "Medium", "Low"]
TIERS = ["domain", "subdomain"]
REQUIRED_FM = ["id", "domain", "tier", "verification_status"]
# front-matter count field -> section number whose heading carries "(N total ...)"
COUNT_SECTIONS = {"interface_count": 4, "feature_count": 5, "procedure_count": 6,
                  "kpi_count": 7, "alarm_count": 8}
SUBCHUNK_SECTIONS = {"features", "procedures", "kpis", "alarms"}
MAX_CHUNK_TOKENS = 500
TARGET_SUBCHUNK_TOKENS = 400


class Report:
    def __init__(self) -> None:
        self.errors: list[dict] = []
        self.warnings: list[dict] = []
        self.info: list[dict] = []

    def error(self, code: str, where: str, msg: str) -> None:
        self.errors.append({"code": code, "where": where, "msg": msg})

    def warn(self, code: str, where: str, msg: str) -> None:
        self.warnings.append({"code": code, "where": where, "msg": msg})

    def note(self, code: str, where: str, msg: str) -> None:
        self.info.append({"code": code, "where": where, "msg": msg})

    def as_dict(self) -> dict:
        return {"errors": self.errors, "warnings": self.warnings, "info": self.info}


def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def tokens(text: str) -> int:
    return math.ceil(len(text.split()) * 1.33)


# --------------------------------------------------------------------------- taxonomy

def load_taxonomy(path: Path, report: Report) -> tuple[dict, list, dict, dict]:
    tax = yaml.safe_load(path.read_text())
    profiles = tax["sme_profiles"]
    levels = {int(k): v for k, v in tax["roadmap_levels"].items()}
    nodes: dict[str, dict] = {}
    domains: list[dict] = []

    def apply_sme(node: dict, key: str | None) -> None:
        prof = profiles.get(key) if key else None
        if key and not prof:
            report.error("taxonomy.sme", node["id"], f"unknown sme profile '{key}'")
        node["priority"] = prof["priority"] if prof else None
        node["complexity"] = prof["complexity"] if prof else None
        node["sme_owner"] = prof["owner"] if prof else None
        node["sme_note"] = prof.get("note") if prof else None
        if not prof:
            report.warn("roadmap.no-sme", node["id"], "not in the SME ownership map (06)")

    for d in tax["domains"]:
        dnode = {
            "id": d["id"], "name": d["name"], "title": d.get("title", d["name"]),
            "domain": d["name"], "tier": "domain", "parent": None, "group": None,
            "verification_status": d["verification_status"], "level": None,
            "source_needed": d.get("source_needed"), "aliases": d.get("aliases", []),
            "children": [],
        }
        apply_sme(dnode, d.get("sme"))
        nodes[dnode["id"]] = dnode
        domains.append({"id": d["id"], "children": dnode["children"]})
        for s in d["subdomains"]:
            if s["id"] in nodes:
                report.error("taxonomy.duplicate", s["id"], "duplicate taxonomy id")
            node = {
                "id": s["id"], "name": s["name"], "title": s["name"], "domain": d["name"],
                "tier": "subdomain", "parent": d["id"], "group": s.get("group"),
                "verification_status": s.get("verification_status", d["verification_status"]),
                "level": s.get("level"), "source_needed": d.get("source_needed"),
                "aliases": s.get("aliases", []), "children": [],
            }
            apply_sme(node, s.get("sme"))
            if node["level"] is None:
                report.warn("roadmap.unplaced", node["id"],
                            "not placed on any level of the Beginner→Expert roadmap (06)")
            elif node["level"] not in levels:
                report.error("roadmap.bad-level", node["id"], f"level {node['level']} undefined")
            nodes[node["id"]] = node
            dnode["children"].append(node["id"])

    for n in nodes.values():
        if n["verification_status"] not in STATUSES:
            report.error("taxonomy.status", n["id"], f"bad verification_status {n['verification_status']}")
        n.update({"has_page": False, "tags": [], "related_nodes": [], "source_docs": [],
                  "counts": {k: None for k in COUNT_SECTIONS}, "needs_discovery_pass": False})
    return nodes, domains, levels, profiles


class Resolver:
    """Map free-text node names used in pages / the seed table onto graph node ids."""

    def __init__(self, nodes: dict) -> None:
        self.nodes = nodes
        self.by_name: dict[str, list[str]] = {}
        for n in nodes.values():
            keys = {n["id"], n["name"], *n["aliases"]}
            if n["tier"] == "domain":
                keys.add(n["domain"])
            for k in keys:
                ids = self.by_name.setdefault(k.lower(), [])
                if n["id"] not in ids:
                    ids.append(n["id"])

    def resolve(self, name: str, context_domain: str | None = None) -> str | None:
        name = name.strip()
        cands = self.by_name.get(name.lower(), [])
        if not cands:
            # "HSS (IMS)" -> "HSS" restricted to the IMS domain
            m = re.match(r"^(.*?)\s*\((\w+)\)$", name)
            if m:
                cands = [c for c in self.by_name.get(m.group(1).lower(), [])
                         if self.nodes[c]["domain"].lower() == m.group(2).lower()]
        if len(cands) > 1 and context_domain:
            same = [c for c in cands if self.nodes[c]["domain"] == context_domain]
            cands = same or cands
        if len(cands) > 1:
            # prefer a domain node over same-named subdomains (e.g. "RAN")
            doms = [c for c in cands if self.nodes[c]["tier"] == "domain"]
            cands = doms or cands
        return cands[0] if len(cands) == 1 else None


# --------------------------------------------------------------------------- pages

FM_RE = re.compile(r"\A---\n(.*?)\n---\n(.*)\Z", re.S)
SECTION_RE = re.compile(r"^## (\d+)\.\s+(.+?)\s*$", re.M)
TRIPLE_RE = re.compile(
    r"^\((?P<s>[^)]+?)\)\s*-\[(?P<p>[A-Z_]+)(?:\s*\{(?P<props>[^}]*)\})?\]->\s*"
    r"\((?P<o>.+?)\)\s*(?://\s*(?P<comment>.*))?$")
TOTAL_RE = re.compile(r"\((\d[\d,]*)\s+total")


def parse_props(s: str | None) -> dict:
    if not s:
        return {}
    return {k: v for k, v in re.findall(r'(\w+)\s*:\s*"([^"]*)"', s)}


def parse_page(path: Path, report: Report) -> dict | None:
    where = f"pages/{path.name}"
    m = FM_RE.match(path.read_text())
    if not m:
        report.error("page.front-matter", where, "missing YAML front-matter block")
        return None
    try:
        fm = yaml.safe_load(m.group(1)) or {}
    except yaml.YAMLError as e:
        report.error("page.front-matter", where, f"YAML error: {e}")
        return None
    body = m.group(2)
    h1 = re.search(r"^# (.+)$", body, re.M)
    title = re.sub(r"\*\*|\[|\]", "", h1.group(1)).strip() if h1 else fm.get("id", path.stem)
    parts = SECTION_RE.split(body)
    preamble = parts[0]
    if h1:
        preamble = preamble.replace(h1.group(0), "", 1)
    sections = []
    for i in range(1, len(parts), 3):
        n, heading, md = int(parts[i]), parts[i + 1], parts[i + 2].strip()
        sections.append({"n": n, "key": SECTION_KEYS[n - 1] if 1 <= n <= 14 else None,
                         "heading": f"{n}. {heading}", "md": md})
    return {"file": path.name, "fm": fm, "title": title, "preamble": preamble.strip(),
            "sections": sections}


def validate_page(page: dict, nodes: dict, report: Report) -> bool:
    where = f"pages/{page['file']}"
    fm = page["fm"]
    ok = True
    for f in REQUIRED_FM:
        if fm.get(f) in (None, ""):
            report.error("schema.required", where, f"front-matter field '{f}' is required")
            ok = False
    if not ok:
        return False
    if not re.fullmatch(r"[a-z0-9.-]+", str(fm["id"])):
        report.error("schema.id", where, f"id '{fm['id']}' must match ^[a-z0-9.-]+$")
    for field, allowed in (("tier", TIERS), ("verification_status", STATUSES),
                           ("complexity", COMPLEXITIES), ("priority", PRIORITIES)):
        if fm.get(field) is not None and fm[field] not in allowed:
            report.error("schema.enum", where, f"{field}='{fm[field]}' not in {allowed}")
    for field in COUNT_SECTIONS:
        v = fm.get(field)
        if v is not None and not isinstance(v, int):
            report.error("schema.type", where, f"{field} must be integer or null, got {v!r}")
    for field in ("source_docs", "tags", "related_nodes"):
        if fm.get(field) is not None and not isinstance(fm[field], list):
            report.error("schema.type", where, f"{field} must be a list")

    node = nodes.get(fm["id"])
    if not node:
        report.error("taxonomy.unknown-page", where, f"page id '{fm['id']}' is not in the taxonomy")
        return False
    if node["domain"] != fm["domain"]:
        report.error("taxonomy.domain", where, f"domain {fm['domain']} ≠ taxonomy {node['domain']}")
    if node["tier"] != fm["tier"]:
        report.error("taxonomy.tier", where, f"tier {fm['tier']} ≠ taxonomy {node['tier']}")
    if node["verification_status"] != fm["verification_status"]:
        report.warn("taxonomy.status", where,
                    f"page says {fm['verification_status']}, taxonomy says {node['verification_status']} (page wins)")
    for field in ("complexity", "priority"):
        if fm.get(field) and node.get(field) and fm[field] != node[field]:
            report.warn("taxonomy.sme-drift", where,
                        f"{field}: page says {fm[field]}, SME map (06) says {node[field]} (page wins)")

    nums = [s["n"] for s in page["sections"]]
    missing = [i for i in range(1, 15) if i not in nums]
    if missing:
        report.error("template.sections", where, f"missing template sections {missing}")
    if nums != sorted(nums) or len(nums) != len(set(nums)):
        report.error("template.order", where, f"sections out of order or duplicated: {nums}")

    # 07 §3.3 — every related node must exist
    for rid in fm.get("related_nodes") or []:
        if rid not in nodes:
            report.error("graph.related-node", where, f"related_nodes entry '{rid}' not in taxonomy")

    # 07 §3.2 — summary counts must match the detail section headings
    by_n = {s["n"]: s for s in page["sections"]}
    for field, n in COUNT_SECTIONS.items():
        sec = by_n.get(n)
        if not sec:
            continue
        m = TOTAL_RE.search(sec["heading"])
        stated = int(m.group(1).replace(",", "")) if m else None
        fmv = fm.get(field)
        if stated is not None and fmv is not None and stated != fmv:
            report.error("drift.count", where,
                         f"{field}={fmv} in front-matter but §{n} heading says {stated}")
        elif stated is not None and fmv is None:
            report.warn("drift.count-null", where,
                        f"{field} is null in front-matter but §{n} heading says {stated}")

    # 02 §4 — no KPI/alarm counts on pages whose source is not a counters guide
    if fm["verification_status"] != "verified":
        for field in ("kpi_count", "alarm_count"):
            if fm.get(field) is not None:
                report.error("guard.unverified-counts", where,
                             f"{field} set on a {fm['verification_status']} page")
    return True


# --------------------------------------------------------------------------- graph

def build_graph(nodes: dict, pages: dict, seed_path: Path, report: Report) -> dict:
    resolver = Resolver(nodes)
    extra: dict[str, dict] = {}
    edges: dict[tuple, dict] = {}

    def endpoint(name: str, predicate: str, ctx: str | None, where: str) -> str:
        nid = resolver.resolve(name, ctx)
        if nid:
            return nid
        m = re.match(r"^(Alarm|Alarm-group)\s*:\s*(.+)$", name)
        if m:
            nid = f"alarm:{slug(m.group(2))}"
            extra.setdefault(nid, {"id": nid, "name": m.group(2).strip(), "type": "Alarm",
                                   "group": m.group(1) == "Alarm-group"})
            return nid
        if predicate == "DOCUMENTED_IN":
            nid = f"doc:{slug(name)}"
            extra.setdefault(nid, {"id": nid, "name": name, "type": "Document"})
            return nid
        nid = f"ext:{slug(name)}"
        if nid not in extra:
            extra[nid] = {"id": nid, "name": name, "type": "External"}
            report.warn("graph.unresolved", where,
                        f"'{name}' does not match any taxonomy node — added as External node")
        return nid

    def add(src: str, pred: str, dst: str, iface: str, origin: str, **flags) -> None:
        key = (src, pred, dst)
        e = edges.get(key)
        if not e:
            e = edges[key] = {"source": src, "target": dst, "type": pred, "interface": "",
                              "origins": [], **flags}
        if iface and iface not in e["interface"]:
            e["interface"] = f"{e['interface']}; {iface}" if e["interface"] else iface
        if origin not in e["origins"]:
            e["origins"].append(origin)

    for n in nodes.values():
        if n["parent"]:
            add(n["parent"], "CONTAINS", n["id"], "", "taxonomy", structural=True)

    seed = yaml.safe_load(seed_path.read_text())["edges"]
    for row in seed:
        s, p, o = row[0], row[1], row[2]
        iface = row[3] if len(row) > 3 else ""
        if s == "*5gcore":
            dst = endpoint(o, p, None, "kg_seed.yaml")
            for nid, n in nodes.items():
                if nid.startswith("paco.5gcore.") and nid != dst:
                    add(nid, p, dst, iface, "kg_seed", wildcard=True)
            continue
        add(endpoint(s, p, None, "kg_seed.yaml"), p, endpoint(o, p, None, "kg_seed.yaml"),
            iface, "kg_seed")

    for pid, page in pages.items():
        ctx = nodes[pid]["domain"]
        sec = next((s for s in page["sections"] if s["key"] == "kg_relationships"), None)
        if not sec:
            continue
        for line in sec["md"].splitlines():
            line = line.strip()
            if not line.startswith("("):
                continue
            m = TRIPLE_RE.match(line)
            if not m:
                report.warn("graph.triple-syntax", f"{pid} §14", f"cannot parse triple: {line}")
                continue
            p = m.group("p")
            src = endpoint(m.group("s"), p, ctx, f"{pid} §14")
            if p == "NEEDS_DISCOVERY_PASS":
                if src in nodes:
                    nodes[src]["needs_discovery_pass"] = True
                continue
            dst = endpoint(m.group("o"), p, ctx, f"{pid} §14")
            props = parse_props(m.group("props"))
            add(src, p, dst, props.get("interface", ""), pid,
                **({"note": m.group("comment").strip()} if m.group("comment") else {}))

    for t in sorted({e["type"] for e in edges.values()} - SCHEMA_EDGE_TYPES):
        n = sum(1 for e in edges.values() if e["type"] == t)
        report.warn("graph.edge-type", "04 §2",
                    f"edge type {t} is used ({n}x) but not defined in the schema's edge table")

    return {"nodes": list(extra.values()), "edges": list(edges.values())}


def cypher(nodes: dict, graph: dict) -> str:
    def lit(v):
        if v is None:
            return "null"
        if isinstance(v, bool):
            return "true" if v else "false"
        if isinstance(v, (int, float)):
            return str(v)
        if isinstance(v, list):
            return "[" + ", ".join(lit(x) for x in v) + "]"
        return "'" + str(v).replace("\\", "\\\\").replace("'", "\\'") + "'"

    out = ["// Generated by pipeline/build.py — load with cypher-shell < graph.cypher", ""]
    for n in nodes.values():
        label = "Domain" if n["tier"] == "domain" else "Subdomain"
        props = {"name": n["name"], "parent_domain": n["domain"], "parent_group": n["group"],
                 "verification_status": n["verification_status"], "complexity": n["complexity"],
                 "priority": n["priority"], "sme_owner": n["sme_owner"], "has_page": n["has_page"],
                 **n["counts"]}
        sets = ", ".join(f"n.{k} = {lit(v)}" for k, v in props.items())
        out.append(f"MERGE (n:{label} {{id: {lit(n['id'])}}}) SET {sets};")
    for n in graph["nodes"]:
        out.append(f"MERGE (n:{n['type']} {{id: {lit(n['id'])}}}) SET n.name = {lit(n['name'])};")
    out.append("")
    for e in graph["edges"]:
        out.append(f"MATCH (a {{id: {lit(e['source'])}}}), (b {{id: {lit(e['target'])}}}) "
                   f"MERGE (a)-[r:{e['type']}]->(b) SET r.interface = {lit(e['interface'])}, "
                   f"r.origins = {lit(e['origins'])};")
    return "\n".join(out) + "\n"


# --------------------------------------------------------------------------- RAG chunks

def split_section(md: str) -> list[str]:
    """Sub-chunk a long list/table section into coherent groups, repeating table headers."""
    lines = md.splitlines()
    header: list[str] = []
    if len(lines) >= 2 and lines[0].startswith("|") and re.match(r"^\|[\s:|-]+\|$", lines[1]):
        header, lines = lines[:2], lines[2:]
    groups, cur = [], []
    for line in lines:
        cur.append(line)
        if tokens("\n".join(header + cur)) >= TARGET_SUBCHUNK_TOKENS:
            groups.append("\n".join(header + cur))
            cur = []
    if cur:
        groups.append("\n".join(header + cur))
    return groups


def node_card(n: dict, nodes: dict) -> str:
    where = n["domain"] + (f" ({n['group']})" if n["group"] else "")
    lines = [f"{n['name']} is a {n['tier']} in the {where} domain of the knowledge portal taxonomy."]
    lines.append(f"Verification status: {n['verification_status']}.")
    if n["sme_owner"]:
        lines.append(f"SME owner: {n['sme_owner']}. Priority: {n['priority']}. Complexity: {n['complexity']}.")
    if n["level"]:
        lines.append(f"Roadmap level: {n['level']}.")
    if n["verification_status"] == "verified-architecture-only":
        lines.append(f"No KPI/counter guide exists for {n['name']} in the current document set; "
                     "features and procedures come from the CPC HLD only.")
    if not n["has_page"]:
        lines.append(f"No detailed page has been generated yet. Source needed: {n['source_needed']}.")
    if n["children"]:
        lines.append("Contains: " + ", ".join(nodes[c]["name"] for c in n["children"]) + ".")
    return " ".join(lines)


def build_chunks(nodes: dict, pages: dict) -> list[dict]:
    chunks = []

    def meta(n: dict, fm: dict | None) -> dict:
        fm = fm or {}
        return {
            "page_id": n["id"], "domain": n["domain"], "parent_group": n["group"],
            "subdomain": n["name"] if n["tier"] == "subdomain" else None, "tier": n["tier"],
            "verification_status": fm.get("verification_status", n["verification_status"]),
            "complexity": fm.get("complexity", n["complexity"]),
            "priority": fm.get("priority", n["priority"]),
            "sme_owner": fm.get("sme_owner", n["sme_owner"]),
            "source_docs": fm.get("source_docs") or [], "tags": fm.get("tags") or [],
        }

    for nid, n in nodes.items():
        text = node_card(n, nodes)
        chunks.append({"chunk_id": f"{nid}#node-card", **meta(n, pages.get(nid, {}).get("fm")),
                       "section": "node_card", "section_title": "Node card (from taxonomy)",
                       "chunk_index": 0, "token_estimate": tokens(text),
                       "citable_source": "content/taxonomy.yaml", "content_type": "node-card",
                       "text": text})

    for pid, page in pages.items():
        n, fm = nodes[pid], page["fm"]
        m = meta(n, fm)
        first_src = (fm.get("source_docs") or ["(no source document)"])[0]
        for sec in page["sections"]:
            if not sec["key"]:
                continue
            text = sec["md"]
            if sec["n"] == 1 and page["preamble"]:
                text = page["preamble"] + "\n\n" + text
            parts = (split_section(text) if sec["key"] in SUBCHUNK_SECTIONS
                     and tokens(text) > MAX_CHUNK_TOKENS else [text])
            for i, part in enumerate(parts):
                chunks.append({
                    "chunk_id": f"{pid}#section-{sec['n']}-{sec['key'].replace('_', '-')}"
                                + (f"-{i}" if len(parts) > 1 else ""),
                    **m, "section": sec["key"], "section_title": sec["heading"],
                    "chunk_index": i, "token_estimate": tokens(part),
                    "citable_source": f"{first_src}, §{sec['heading']}",
                    "content_type": CONTENT_TYPE[sec["key"]], "text": part,
                })
    return chunks


COPILOT_PROMPT = """You are the Telecom Copilot. Answer only from the retrieved chunks.

When answering, cite the page id and section (e.g. "paco.5gcore.amf §7 KPIs") and the
source_docs field. If the retrieved chunk's verification_status is "draft" or
"conceptual", prefix the answer with: "Based on preliminary/unverified source material: ..."
Never state a KPI/alarm name that is not present in a retrieved chunk's kpis/alarms
section — if the user asks about a KPI for a verified-architecture-only NF
({arch_only}),
respond that no KPI/counter guide exists in the current document set for that NF.
"""


# --------------------------------------------------------------------------- main

def build(content: Path, out: Path) -> tuple[dict, Report]:
    report = Report()
    nodes, domains, levels, _ = load_taxonomy(content / "taxonomy.yaml", report)

    pages: dict[str, dict] = {}
    for path in sorted((content / "pages").glob("*.md")):
        page = parse_page(path, report)
        if page and validate_page(page, nodes, report):
            pid = page["fm"]["id"]
            if pid in pages:
                report.error("page.duplicate", f"pages/{path.name}", f"id '{pid}' already defined")
                continue
            pages[pid] = page
            n, fm = nodes[pid], page["fm"]
            n.update({"has_page": True, "title": page["title"], "tags": fm.get("tags") or [],
                      "related_nodes": fm.get("related_nodes") or [],
                      "source_docs": fm.get("source_docs") or [],
                      "verification_status": fm["verification_status"],
                      "counts": {k: fm.get(k) for k in COUNT_SECTIONS},
                      "last_verified": str(fm.get("last_verified") or "")})
            for f in ("complexity", "priority", "sme_owner"):
                if fm.get(f):
                    n[f] = fm[f]

    graph = build_graph(nodes, pages, content / "kg_seed.yaml", report)
    chunks = build_chunks(nodes, pages)

    n_sub = sum(1 for n in nodes.values() if n["tier"] == "subdomain")
    n_dom = len(nodes) - n_sub
    report.note("taxonomy.count", "01_TAXONOMY.md",
                f"taxonomy tree has {n_dom} domains and {n_sub} subdomains "
                "(the prose in 01/README states 64 subdomains — the tree is authoritative)")
    report.note("coverage", "pages/",
                f"{len(pages)} of {len(nodes)} nodes have an authored page; "
                f"{len(nodes) - len(pages)} render as stubs until their source is processed")

    blueprint = {p.name: p.read_text() for p in sorted((content / "blueprint").glob("*.md"))}
    arch_only = [n["name"] for n in nodes.values()
                 if n["verification_status"] == "verified-architecture-only"]
    prompt = COPILOT_PROMPT.format(arch_only=", ".join(arch_only))

    graph_nodes = [{"id": n["id"], "name": n["name"], "type": "Domain" if n["tier"] == "domain"
                    else "Subdomain", "domain": n["domain"], "group": n["group"],
                    "verification_status": n["verification_status"], "has_page": n["has_page"],
                    "kpi_count": n["counts"]["kpi_count"],
                    "feature_count": n["counts"]["feature_count"]} for n in nodes.values()]
    graph_full = {"nodes": graph_nodes + graph["nodes"], "edges": graph["edges"]}

    portal = {
        "meta": {"built_at": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
                 "nodes": len(nodes), "domains": n_dom, "subdomains": n_sub,
                 "pages": len(pages), "chunks": len(chunks),
                 "edges": len(graph["edges"]), "section_keys": SECTION_KEYS},
        "domains": domains,
        "nodes": nodes,
        "pages": {pid: {"title": p["title"], "preamble": p["preamble"], "sections": p["sections"],
                        "file": p["file"]} for pid, p in pages.items()},
        "levels": levels,
        "graph": graph_full,
        "chunks": chunks,
        "blueprint": blueprint,
        "report": report.as_dict(),
        "copilot": {"arch_only": arch_only, "system_prompt": prompt},
    }

    out.mkdir(parents=True, exist_ok=True)
    (out / "portal.js").write_text("window.PORTAL = " + json.dumps(portal, ensure_ascii=False) + ";\n")
    (out / "graph.json").write_text(json.dumps(graph_full, indent=1, ensure_ascii=False))
    (out / "graph.cypher").write_text(cypher(nodes, graph))
    (out / "chunks.jsonl").write_text(
        "".join(json.dumps(c, ensure_ascii=False) + "\n" for c in chunks))
    (out / "build_report.json").write_text(json.dumps(report.as_dict(), indent=1, ensure_ascii=False))
    (out / "copilot_system_prompt.txt").write_text(prompt)
    return portal, report


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--content", type=Path, default=ROOT / "content")
    ap.add_argument("--out", type=Path, default=ROOT / "site" / "data")
    ap.add_argument("--allow-errors", action="store_true",
                    help="write output and exit 0 even if the validation gate finds errors")
    ap.add_argument("-q", "--quiet", action="store_true", help="only print the summary line")
    args = ap.parse_args(argv)

    portal, report = build(args.content, args.out)
    m = portal["meta"]
    if not args.quiet:
        for level, items in (("ERROR", report.errors), ("WARN", report.warnings), ("INFO", report.info)):
            for it in items:
                print(f"{level:5} {it['code']:24} {it['where']:28} {it['msg']}")
    print(f"built {m['nodes']} nodes ({m['domains']} domains, {m['subdomains']} subdomains), "
          f"{m['pages']} pages, {m['chunks']} chunks, {m['edges']} edges -> {args.out} | "
          f"{len(report.errors)} errors, {len(report.warnings)} warnings")
    return 1 if report.errors and not args.allow_errors else 0


if __name__ == "__main__":
    sys.exit(main())
