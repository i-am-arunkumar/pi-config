# pi-herdr (local extension)

Locally maintained, unscoped Pi extension. Loaded automatically from this directory's package.json.
Reports working, blocked, and idle states to the current Herdr pane. Also supplies /herdr,
an optional sibling-agent widget, bounded sidebar metadata, and a Herdr bootstrap skill.

Native ui_prompt_start/ui_prompt_end events detect dialogs. The local ask_user_question
extension also sends paired herdr:blocked events with a question ID and session ID.
Question and dialog tracking are separate: closing a nested dialog cannot prematurely
clear a pending question. Events from other sessions are ignored.

Requires Pi's public prompt lifecycle events (tested with Pi 1.5.0).
Only TUI sessions report lifecycle state. RPC/print/JSON sessions do not report it.
Normal prose questions in assistant responses are not blocking UI prompts.

## Maintenance

Runtime dependencies are bundled; there is no scoped package or external toolkit dependency.
The toolkit source is vendored at ../pi-tui-kit; original MIT notices are preserved.
Bundled diff and grok-mermaid notices are retained under vendor/ as well.
The bundled skill is enabled by the global settings skills path ./extensions/pi-herdr/skills.
Source provenance: local checkout of pi-extensions/packages/pi-herdr and packages/pi-tui-kit.

Rebuild using an existing esbuild installation:
```sh
PI_HERDR_BUILD_TOOLS=/home/arun/projects/pi-extensions node scripts/build.mjs
npm test
```
The build script also supports package-local development dependencies listed in package.json.
Tests use the current Pi 1.5.0 Nix store path by default. After a Pi upgrade, set
PI_HERDR_PI_MODULES to the replacement installation's lib/pi/node_modules directory.

Run /reload after changes. Do not enable the old herdr-agent-state.ts reporter alongside this package.
The prior reporter and question extension were backed up under ~/.pi/agent/backups/herdr-migration/.

Preferences: ~/.pi/agent/pi-herdr.json, with {"widget": false} to hide the sibling widget.
State reporting remains enabled when the widget is hidden.
Reporting is best-effort over HERDR_SOCKET_PATH and uses HERDR_PANE_ID.
The bootstrap skill obtains control guidance from the installed herdr --skill command.

## License

MIT. This is a local fork, not a new claim of upstream authorship.
See LICENSE and ../pi-tui-kit/LICENSE for retained copyright notices.
