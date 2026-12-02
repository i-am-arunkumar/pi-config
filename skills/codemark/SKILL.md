---
name: codemark
description: >
  Manage structural code bookmarks that survive refactoring. Use when asked to
  remember, bookmark, mark, or find code; restore context from previous sessions;
  and proactively save critical entry points, boundaries, or cross-file relationships.
allowed-tools: Bash(codemark *)
---

# Codemark

`codemark` stores AST-based bookmarks rather than fragile file:line references.
Use `codemark <command> --help` for flags not covered here.

## Restore and discover

```bash
codemark list --health active --format line
codemark search "concept" --semantic
codemark list --file src/example.rs --health active
codemark list --tag feature:auth
codemark tour list
codemark tour show <collection> --format markdown
codemark show <id> --format markdown
```

For an invocation with arguments: search natural-language text; show bookmark
IDs; use `open <id>` only when asked to open in an editor. Prefer a collection
summary before opening many individual bookmarks. `list --tag` accepts one tag;
`search` has no `--tag` flag.

## Create useful bookmarks

Bookmark only code worth rediscovering: entry points, execution boundaries,
configuration, error handling, and important relationships. Prefer a focused
statement or function over an entire class.

```bash
codemark add --file src/example.rs --range 20-35 --dry-run
codemark add --file src/example.rs --range 20-35 \
  --note "What this code does and why it matters" \
  --context "Module: example | Called by: request handler" \
  --tag module:example --tag feature:requests --tag role:handler \
  --collection request-flow --created-by pi
```

- Always pass `--file`. Prefer `--range` (line, span, or line:column).
- Every agent-created bookmark/annotation needs `--created-by`: use `pi`,
  `claude`, `codex`, or `copilot` for your runtime—not `user` or `agent`.
- **Notes:** durable explanations. **Comments:** task/PR/debugging discussion.
  Both flags are repeatable; keep task chatter out of notes.
- Include module/package context. Infer it from source/build layout; do not
  invent packages or namespaces. Useful tags: `module:`, `package:`, `crate:`,
  `namespace:`, `feature:`, `layer:`, `role:`, `security:`, `task:`.
- Group related bookmarks with `--collection`. Collections use `--description`,
  not `--note`; attach relevant links with `tour link add`.

## Ambiguous query recovery

1. Inspect the selected source. Do not span unrelated adjacent statements.
2. Retry `--dry-run` with one complete statement or the enclosing named function.
3. Require exactly one intended match before saving.
4. If still ambiguous, use a snippet or grammar-specific raw query as a last
   resort. Inspect actual AST kinds/fields; do not copy assumptions across languages.

Template compatibility warnings are separate from query errors. Preserve custom
files; do not delete/reset templates to fix ambiguity.

## Maintain context

```bash
codemark edit <id> --note "Additional durable context" --created-by pi
codemark edit <id> --comment "Task-specific finding" --created-by pi
codemark tour add <collection> <id>
codemark health status
codemark health check --collection <collection> --validate-only
codemark tour diff --since HEAD~3
```

Enrich existing bookmarks rather than creating duplicates. Validate the relevant
collection before handing work off; avoid destructive maintenance unless requested.

## Language support

```bash
codemark languages list
codemark languages validate
```

Do not assume runtime grammars are installed. Prefer compatible WASM grammars
and curated profiles over adding built-in language variants. Check
`codemark languages --help` before installation. Local-file `languages add`
starts with an empty profile; grammar loading alone does not guarantee useful
bookmarking. Test declarations, nested targets, and resolution after line shifts.

Load supporting files **only when needed**:
- `queries/<language>.md`: Swift, Rust, TypeScript, Python, Go, Java, C#, Dart,
  Kotlin, and C++ use lowercase filenames (`csharp.md`, `cpp.md`).
- `queries/common.md`: cross-language query strategies.
- `templates.md`: annotation guidance; `examples.md`: extended workflows.
