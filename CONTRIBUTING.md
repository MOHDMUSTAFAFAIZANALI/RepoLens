# Contributing to RepoLens

Start with a small reproducible example. An import-resolution bug usually needs just two or three files. Include the expected edge, the actual edge and the browser or Node version. Replace any private code and credentials with invented examples.

## Development

1. Fork the project and create a branch for one change.
2. Use Node.js 20 or newer. Run `npm test` before editing.
3. For changes to graph behavior, add an assertion in core.test.js. Keep tests deterministic and mock network calls.
4. Serve the folder over local HTTP as shown in the README. Check the sample map, file selection, narrow layout and Markdown export when changing the interface.
5. Run the suite again. Open a pull request describing the problem, the change and the checks you ran.

Keep the default reader independent of third-party services beyond GitHub. Never execute files being inspected or insert unescaped paths or source into markup. Discuss new dependencies or external data transfers before implementation.

Good first contributions include a failing test for an unsupported import form, clearer setup hints for a specific manifest or a keyboard navigation improvement.
