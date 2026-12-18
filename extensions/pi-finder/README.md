# pi-finder

A unified Pi session and message finder. The active session name appears beside the Finder title. The session browser uses aligned `SESSION`, `UPDATED`, and `MESSAGES` columns, marks forked and cloned sessions with `[CHILD]`, and offers **Open parent session**. The session actions can name any session using Pi’s native `/name` semantics; naming a different session asks before switching to it. Session IDs are shown with the selected session, and the session action menu also offers confirmed deletion. Selection/star state and the message preview stay separate.

## Commands

- `/finder [query]` — open the interactive full-screen session browser. The query matches session names, paths, user messages, and agent responses.
- `/find <keyword>` — open the interactive message browser for the current session.
- In the Messages view, messages from all indexed sessions are listed together with their session name, newest first; open a row to see its full message.
- `/stars` — browse starred sessions and messages.
- `/star-last` — star the latest assistant response in the active session; the Pi message label is updated too.
- Session actions include **Set session name with Pi /name**. Naming a different session asks before switching to it, then applies the native Pi name.

## TUI controls

- All sessions, This directory, and Messages are separate top-level views; use `Tab` or click a tab to switch.
- `↑` / `↓` — move through sessions or messages
- Mouse: click a tab to switch views, click a row to select, double-click to open, and use the wheel to scroll
- `/` — enter filter mode, then type to filter the current list
- Click the filter chips to choose All, User, Agent, Tool, or Starred; text filters also accept `user:`, `agent:`, and `tool:` prefixes
- `f` — toggle starred-only filtering for the current Sessions or Messages view (legacy shortcut)
- `Esc` while filtering — clear/exit the filter; press again to go back or close
- `Backspace` — remove a filter character
- `Enter` — open a session or preview a message
- `Alt+S` — star/unstar the selected session or message, including while filtering (`s` remains ordinary filter text)
- `r` — resume the selected session when not filtering; `Alt+R` resumes the selected filtered session
- `x` — permanently delete the selected session (asks for confirmation; the active session cannot be deleted)
- `Esc` — go back or close the finder

Inside a session or result:

- Browse all messages
- Browse agent responses
- Search within that session
- Star/unstar a session or individual message
- Resume a previous session

Bookmarks and the incremental search index are stored in Pi Finder's own agent-directory subfolder, outside the session JSONL files:

```text
<agent-dir>/pi-finder/bookmarks.json
<agent-dir>/pi-finder/index.json
```

The index stores parsed session/message text with source-file size and modification time. Finder stats session files on each open and reparses only added or changed files; deleted sessions are pruned. The index and atomic-write temporary files are excluded from this agent-config Git repository.

For the active session, message stars are also mirrored to Pi labels so they appear in `/tree`. Pi-native `/name` titles take precedence. Session names are read from the latest `session_info` entry, so `/name` edits appear on the next Finder scan.

Pi Finder provides session/message search, bookmarks, and session resume in one interface. Use Pi’s standard `/name` command or Finder’s session action to name sessions.

Reload after installation:

```text
/reload
```
