import type { BlastRadiusGuard, ExternalDirectoryRequest, SecurityCheck, ToolCallSecurityEvent } from "./blast_radius.js";

type PermissionPrompt = (request: ExternalDirectoryRequest) => Promise<boolean>;

/** Session-only grants. The UI is injected so checks never recursively invoke tools. */
export class ExternalDirectoryPermissions {
  private generation = 0;
  private pending = new Map<string, Promise<boolean>>();

  constructor(private guard: BlastRadiusGuard) {}

  reset(): void {
    this.generation += 1;
    this.pending.clear();
    this.guard.clearExternalDirectoryApprovals();
  }

  async verify(
    event: ToolCallSecurityEvent,
    cwd: string,
    prompt?: PermissionPrompt,
    signal?: AbortSignal,
  ): Promise<SecurityCheck> {
    const check = this.guard.verifyToolCall(event, cwd);
    const request = check.externalDirectory;
    if (!check.block || !request) return check;
    if (!prompt || signal?.aborted) {
      return { ...check, reason: `${check.reason} Interactive approval is unavailable or the operation was cancelled.` };
    }
    const generation = this.generation;
    let decision = this.pending.get(request.directory);
    if (!decision) {
      decision = Promise.resolve().then(() => {
        if (generation !== this.generation || signal?.aborted) return false;
        return prompt(request);
      }).then(answer => answer === true, () => false);
      this.pending.set(request.directory, decision);
    }
    try {
      const approved = await decision;
      if (!approved || signal?.aborted || generation !== this.generation) {
        return { ...check, reason: `[ToolFlow Workspace Guard] External directory access was not approved: "${request.directory}".` };
      }
      // Resolve again: a directory/symlink may have changed while the dialog was open.
      // Do not turn approval of an old physical directory into approval of a new one.
      const latest = this.guard.verifyToolCall(event, cwd);
      if (!latest.block) return latest;
      if (latest.externalDirectory?.directory !== request.directory) return latest;
      this.guard.allowExternalDirectory(request.directory);
      return this.guard.verifyToolCall(event, cwd);
    } catch {
      return { ...check, reason: `[ToolFlow Workspace Guard] Could not safely approve "${request.directory}"; the operation remains blocked.` };
    } finally {
      if (this.pending.get(request.directory) === decision) this.pending.delete(request.directory);
    }
  }
}
