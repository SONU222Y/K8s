# Getting started: a step-by-step guide for beginners

![Flow diagram of all the steps](images/01_flow.png)

## Part A. One-time setup on your computer

### Step 1. Install two tools
| Tool | Why you need it | Get it from |
|---|---|---|
| **Git** | downloads the project and saves your changes | https://git-scm.com/downloads |
| **Python 3.10 or newer** | runs the build script | https://www.python.org/downloads (on Windows, tick **"Add Python to PATH"**) |

Open a **terminal**. On Windows that's PowerShell, on a Mac it's the Terminal app. Check that both tools work:

```bash
git --version
```

```bash
python3 --version
```

> **Windows:** type `python` wherever this guide says `python3`.

### Step 2. Download the project
```bash
git clone https://github.com/sonu222y/k8s.git
```

```bash
cd k8s
```

```bash
git checkout claude/optimistic-bohr-qa7yre
```

### Step 3. Install the one Python library the build needs
```bash
python3 -m pip install -r requirements.txt
```

## Part B. Build and view the portal

### Step 4. Build
```bash
python3 pipeline/build.py
```
The last line should look like this:
```
built 76 nodes (7 domains, 69 subdomains), 7 pages, 174 chunks, 153 edges ... | 0 errors, 20 warnings
```
- **0 errors** means the build worked.
- **Warnings** are fine. They point at gaps in the blueprint and don't stop the build.

![Build output](images/02_build.png)

### Step 5. Start a small web server
```bash
cd site
```

```bash
python3 -m http.server 8000
```
Leave this terminal open. The server runs until you press **Ctrl+C**.

![Server running](images/03_server.png)

### Step 6. Open the portal
Go to **http://localhost:8000** in your browser.

| Tab | What you see |
|---|---|
| Home | Totals, the four surfaces, the domains |
| Left sidebar | The domain tree. A filled dot means a written page. A hollow dot means a stub (not written yet) |
| Explorer | Search plus filters for every node |
| Graph | Click a node to see its connections |
| Copilot | Ask a question and get matching passages with their sources |
| Roadmap | The 14 learning levels. Tick a node when you've learned it |
| Build report | Every error and warning from the last build |

![Portal home page](images/04_home.png)

## Part C. Add your own page (worked example: IMS → HSS)

### Step 7. Find the id of the node you want to write
Open the **Explorer** and search `HSS`. The grey text under the name is its id: `ims.hss`.
Every id is listed in `content/taxonomy.yaml`. A page's id must be one of them.

![Finding the id in the Explorer](images/05_explorer.png)

![HSS before the page exists](images/06_stub.png)

### Step 8. Copy the template into the pages folder
Open a **second** terminal (the first one is busy running the server) and go to the `k8s` folder.

Mac/Linux:
```bash
cp content/templates/PAGE_TEMPLATE.md content/pages/IMS_HSS.md
```
Windows:
```powershell
copy content\templates\PAGE_TEMPLATE.md content\pages\IMS_HSS.md
```
**Where:** pages always go in `content/pages/`. The file name can be anything that ends in `.md`.

### Step 9. Fill in the page
Open `content/pages/IMS_HSS.md` in any text editor. VS Code is a good free one.

The **top part** between the two `---` lines is the front-matter, the page's "ID card":
- `id`: the id from Step 7
- `verification_status`: use `verified` **only** if your facts come from an official counters or alarms guide
- the counts (`kpi_count` and the others): a number, or `null` if you don't know.
  If you put a number, the matching heading must say the same, for example `## 4. Interfaces (9 total)`.
- `related_nodes`: ids only, for example `[ims.cscf, ims.tas]`

The **bottom part** has 14 sections, `## 1. Overview` through `## 14. Knowledge Graph Relationships`.
- Keep all 14 headings, numbers included.
- Replace the placeholder text with **real facts from your documents**.
- Don't guess KPI or alarm names. If you don't have them, write "Not available in current source documents."

![Editing the page file](images/07_edit_file.png)

### Step 10. Rebuild
In the second terminal:
```bash
python3 pipeline/build.py
```

### Step 11. See the result

![Rebuild output with 8 pages](images/08_rebuild.png)

![HSS page after the rebuild](images/09_after.png)
Refresh the browser (F5). You don't need to restart the server.
- Sidebar: **HSS** under IMS now has a filled dot.
- Clicking it shows your page.
- Explorer: HSS no longer says "stub".
- Copilot: questions about HSS now find your text.
- Graph: the HSS node is filled in, and new relationships from section 14 appear.

## Part D. When the build fails

The build prints lines that start with `ERROR`. Each one names the file and says what's wrong:

![What an error looks like](images/10_error.png)

| Error code | Meaning | Fix |
|---|---|---|
| `taxonomy.unknown-page` | the `id` isn't in taxonomy.yaml | copy the exact id from the Explorer |
| `schema.enum` | a value isn't on the allowed list | use one of the values shown in the template comments |
| `template.sections` | a section heading is missing or renamed | restore `## N. Title` |
| `drift.count` | a front-matter count ≠ the "(N total)" in the heading | make the two numbers the same |
| `graph.related-node` | a `related_nodes` entry doesn't exist | fix or remove that id |
| `guard.unverified-counts` | KPI or alarm counts on a non-verified page | set them to `null` |
| `page.front-matter` | the YAML block is broken | check the `---` lines, colons and indentation |

## Part E. Save your work to GitHub
```bash
git add content/pages/IMS_HSS.md
```

```bash
git commit -m "Add HSS page"
```

```bash
git push
```

## Part F. Later: Docker and Kubernetes (optional)
Once you've installed Docker:
```bash
docker build -t telecom-knowledge-portal .
```

```bash
docker run --rm -p 8080:8080 telecom-knowledge-portal
```
Then open http://localhost:8080. For Kubernetes, see the `k8s/` folder and the main README.
