# RepoLens

**See what depends on a file before you change it.** Explore the import graph of a public GitHub repository or a folder on your device, then take a Markdown guide into your first code review.

[Open the live explorer](https://repolens-x9apis.v2.appdeploy.ai/) · [Report a bug](https://github.com/MOHDMUSTAFAFAIZANALI/RepoLens/issues) · [Contribute](CONTRIBUTING.md)

## Try it in 30 seconds

1. In the sample storefront, select **money.ts** in the architecture map.
2. **Used by** shows the two views that import the formatter. **Change impact** also includes App.tsx, which imports those views. Consider checking all three when changing money formatting.
3. Select **Focus on file** for the immediate neighborhood. Drag the background to pan, use zoom controls to magnify, and click **Fit map** to reset.
4. Enter `MOHDMUSTAFAFAIZANALI/RepoLens` to inspect this project, or select **Open folder** to read your own files locally.

```mermaid
flowchart LR
  A["App.tsx"] --> B["Catalog.tsx"]
  A --> C["Cart.tsx"]
  A --> D["Checkout.tsx"]
  B --> M["money.ts"]
  C --> M
  C --> T["total.ts"]
  D --> T
  B --> P["products.ts"]
  D --> O["orders.ts"]
```

*The built-in example. Arrows point from an importer to a dependency.*

| View | What you can learn |
| --- | --- |
| Architecture | Follow resolved imports and inspect direct and indirect consumers. |
| Files | Find a symbol or path and read the matching source. |
| Insights | Spot highly imported files, compare language counts and review branch estimates. |
| Guide | See suggested entry points, detected package scripts and a contribution checklist. |

The Markdown export includes paths, references, counts and setup suggestions. It omits source bodies. Review reports before sharing them.

## Run locally

The browser app uses standard ES modules. No npm installation or API key is required. Serve the cloned directory with any static file server. For example, with Python 3 installed, run the following commands and open [localhost](http://127.0.0.1:8000).

```sh
git clone https://github.com/MOHDMUSTAFAFAIZANALI/RepoLens.git
cd RepoLens
python -m http.server 8000 --bind 127.0.0.1
```

### Command line

With Node.js 20 or newer, generate a guide or list the files that depend on one file. Specify paths relative to the scanned folder, with forward slashes.

```sh
node cli.js . --impact core.js
node cli.js . > ../guide.md
npm test
```

The CLI ignores hidden entries and symbolic links. It reads at most 300 eligible files and prints its coverage. A missing dependency can make change impact incomplete.

### Local questions

Optional Q&A runs from the CLI with a running [Ollama](https://ollama.com/) service and an installed local model. Replace the example model with one you have installed.

```sh
node cli.js . --ask "How does impact handle cycles?" --model llama3.2
```

This command sends the question and up to six excerpts (1,800 characters each) to the local service at `127.0.0.1:11434`. Use a local model you trust. Matching is keyword based. Verify citations against the files before acting on an answer. The website does not make model requests.

## How analysis works

- `github.js` checks the repository name, obtains the HEAD commit and recursive tree, and fetches up to 60 eligible files from that commit with five concurrent readers. GitHub rate limits, private projects, truncated trees or unreadable files can limit coverage. Use a local folder for a larger sample.
- `core.js` matches common import statements, resolves paths in memory and builds a reverse index. A breadth-first walk with a visited set finds transitive dependents without looping on cycles.
- `app.js` draws an SVG graph and exposes the inspector, search, metrics and guide. The overview shows up to six nodes per column. Select a path in Files and return to Architecture to explore it.
- `cli.js` reuses the same analysis in Node. `core.test.js` tests graph traversal, import resolution, reports and error handling with no network access.

**Scope.** The browser reads up to 300 eligible local files in memory. File selection does not upload them. The public GitHub option contacts GitHub directly. No analyzed code is executed. The reader skips common build folders, binary content and files over 160,000 bytes. See `eligible` in core.js for supported extensions.

**Accuracy.** Static matching targets common JavaScript, TypeScript and Python imports plus simple HTML and CSS links. Other supported files remain searchable. Computed paths, aliases, framework conventions and complex statements may be missed. Text inside strings may look like imports. Branch markers are keyword and operator counts, not a formal complexity score. Review scripts and code before running unfamiliar projects.

## Roadmap

- Add import resolution fixtures for monorepo aliases and Python packages.
- Add a comparison view for two revisions.
- Improve keyboard navigation and screen-reader summaries of the graph.

MIT licensed. Issues and focused pull requests are welcome.
