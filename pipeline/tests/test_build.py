"""Tests for pipeline/build.py — run with: python3 -m unittest discover -s pipeline/tests"""
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import build  # noqa: E402

CONTENT = build.ROOT / "content"


class RealContentTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = Path(tempfile.mkdtemp())
        cls.portal, cls.report = build.build(CONTENT, cls.tmp)

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.tmp)

    def test_gate_passes_on_shipped_content(self):
        self.assertEqual(self.report.errors, [], self.report.errors)

    def test_taxonomy_shape(self):
        m = self.portal["meta"]
        self.assertEqual(m["domains"], 7)
        self.assertEqual(m["subdomains"], 69)
        self.assertEqual(m["pages"], 7)

    def test_every_page_has_14_sections(self):
        for pid, page in self.portal["pages"].items():
            self.assertEqual([s["n"] for s in page["sections"]], list(range(1, 15)), pid)

    def test_chunks_carry_required_metadata(self):
        need = {"chunk_id", "page_id", "section", "section_title", "chunk_index",
                "token_estimate", "citable_source", "verification_status", "domain", "text"}
        ids = set()
        for c in self.portal["chunks"]:
            self.assertTrue(need <= c.keys(), c["chunk_id"])
            self.assertNotIn(c["chunk_id"], ids)
            ids.add(c["chunk_id"])
        lines = (self.tmp / "chunks.jsonl").read_text().splitlines()
        self.assertEqual(len(lines), len(self.portal["chunks"]))

    def test_graph_edges_reference_existing_nodes(self):
        g = json.loads((self.tmp / "graph.json").read_text())
        ids = {n["id"] for n in g["nodes"]}
        for e in g["edges"]:
            self.assertIn(e["source"], ids)
            self.assertIn(e["target"], ids)

    def test_aliases_resolve(self):
        edges = {(e["source"], e["type"], e["target"]) for e in self.portal["graph"]["edges"]}
        self.assertIn(("ims.cscf", "COMMUNICATES_WITH", "ims.hss"), edges)       # "HSS (IMS)"
        self.assertIn(("ims.tas", "DEPENDS_ON", "paco.5gcore.udr"), edges)       # "UDR (PACO)"
        self.assertIn(("cms", "MANAGES", "paco"), edges)                         # domain name
        self.assertIn(("ran.o-ran", "SPECIALIZES", "ran.architecture"), edges)   # "RAN Architecture"

    def test_needs_discovery_pass_becomes_flag_not_edge(self):
        self.assertTrue(self.portal["nodes"]["mde"]["needs_discovery_pass"])
        self.assertFalse(any(e["type"] == "NEEDS_DISCOVERY_PASS" for e in self.portal["graph"]["edges"]))

    def test_arch_only_nodes_listed_for_copilot_guard(self):
        self.assertEqual(len(self.portal["copilot"]["arch_only"]), 17)
        self.assertIn("SMF", self.portal["copilot"]["system_prompt"])


class GateTest(unittest.TestCase):
    """The validation gate must reject the failure modes listed in 07_GENERATION_PLAN §3."""

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.content = self.tmp / "content"
        shutil.copytree(CONTENT, self.content)
        self.page = self.content / "pages" / "IMS_CSCF.md"

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def run_gate(self):
        _, report = build.build(self.content, self.tmp / "out")
        return {e["code"] for e in report.errors}

    def edit(self, old, new):
        text = self.page.read_text()
        self.assertIn(old, text)
        self.page.write_text(text.replace(old, new, 1))

    def test_count_drift(self):
        self.edit("feature_count: 35", "feature_count: 40")
        self.assertIn("drift.count", self.run_gate())

    def test_unknown_related_node(self):
        self.edit("related_nodes: [ims.hss,", "related_nodes: [ims.nope,")
        self.assertIn("graph.related-node", self.run_gate())

    def test_bad_enum(self):
        self.edit("complexity: Expert", "complexity: Wizard")
        self.assertIn("schema.enum", self.run_gate())

    def test_missing_section(self):
        self.edit("## 12. Learning Path", "## Learning Path")
        self.assertIn("template.sections", self.run_gate())

    def test_unverified_page_with_counts(self):
        self.edit("verification_status: verified", "verification_status: draft")
        self.assertIn("guard.unverified-counts", self.run_gate())

    def test_page_for_unknown_node(self):
        self.edit("id: ims.cscf", "id: ims.not-in-taxonomy")
        self.assertIn("taxonomy.unknown-page", self.run_gate())

    def test_new_page_replaces_stub(self):
        text = self.page.read_text().replace("id: ims.cscf", "id: ims.hss").replace(
            "subdomain: CSCF", "subdomain: HSS").replace("related_nodes: [ims.hss, ", "related_nodes: [")
        (self.content / "pages" / "IMS_HSS.md").write_text(text)
        portal, report = build.build(self.content, self.tmp / "out")
        self.assertEqual(report.errors, [])
        self.assertTrue(portal["nodes"]["ims.hss"]["has_page"])
        self.assertEqual(portal["meta"]["pages"], 8)


class SubchunkTest(unittest.TestCase):
    def test_long_table_is_split_with_header_repeated(self):
        rows = "\n".join(f"| KPI_{i} | category {i} with a few descriptive words |" for i in range(200))
        md = "| KPI | Category |\n|---|---|\n" + rows
        parts = build.split_section(md)
        self.assertGreater(len(parts), 1)
        for p in parts:
            self.assertTrue(p.startswith("| KPI | Category |\n|---|---|"))
            self.assertLessEqual(build.tokens(p), build.MAX_CHUNK_TOKENS)


if __name__ == "__main__":
    unittest.main()
