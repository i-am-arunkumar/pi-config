# External-directory write permissions

ToolFlow's workspace guard asks before allowing a guarded file-mutation tool (including
`write` and `edit`) to target a file outside the current workspace. Reads are unchanged.

The prompt uses the shared `promptUserQuestion` UI exported by the installed
`../ask-user-question.ts` extension. There is no recursive tool invocation, no second
question-tool registration, and no need to have the question tool active in the model's
loadout. Its existing shared UI lock and Herdr waiting events are retained.

## Decisions

- **Deny (Recommended):** leave the original operation blocked.
- **Allow this directory for this session:** approve the displayed physical parent
  directory and its descendants, then revalidate and continue the original operation.
- Escape, Other/free-form input, UI errors, unavailable UI, and aborted operations do
  not grant permission. Only selecting the explicit Allow option grants access.

Approvals are in memory only. Session startup/replacement, shutdown, and `/reload`
clear them. Workflow-stage transitions do not clear them. Concurrent requests for the
same directory share one pending prompt; different directories get separate prompts.
No persistent directory allowlist is written.

Sensitive-file rules (including `.git`, environment files, and protected lockfiles),
review isolation, and strict artifact scope remain separate protections. Directory
approval cannot override them. Bash Guard and ToolFlow's shell-command audit are
unchanged; this is not an operating-system sandbox or a comprehensive shell parser.

Paths are resolved through existing filesystem ancestors before granting access.
Workspace symlinks pointing outside the workspace require approval of their physical
parent directory. Symlink escapes from an approved directory need separate approval.
Paths are rechecked after answering. Dangling symlinks and inaccessible paths fail
closed. As with the existing accident guard, this does not provide kernel-enforced
protection against concurrent hostile filesystem changes.

## Files

- `blast_radius.ts`: physical-path checks and approved-root enforcement.
- `external_permissions.ts`: session grants, prompt coalescing, and stale-answer checks.
- `index.ts`: lifecycle reset and shared question-UI wiring.
- `../ask-user-question.ts`: shared prompt helper used by both the tool and this gate.

## Verification

```sh
node --test ~/.pi/agent/extensions/toolflow/tests/external_permissions.test.mjs
node --test ~/.pi/agent/extensions/pi-herdr/test/lifecycle.test.mjs
```

Tests default to the current Pi 1.5.0 Nix installation. Override
`PI_TOOLFLOW_PI_MODULES` (and `PI_HERDR_PI_MODULES` for the second suite) with a replacement
installation's `lib/pi/node_modules` directory after upgrading Pi.

Pre-change files are backed up in
`~/.pi/agent/backups/toolflow-external-permissions/`.
