# pi-finder

A unified Pi session and message finder. The session browser uses aligned `SESSION`, `UPDATED`, and `MESSAGES` columns, marks forked sessions with `[FORK]`, and shows their parent session path in the session actions. Selection/star state and the message preview stay separate.

## Commands

- `/finder [query]` — open the interactive full-screen session browser. The query matches session names, paths, user messages, and agent responses.
- `/find <keyword>` — open the interactive message browser for the current session.
- `/stars` — browse starred sessions and messages.
- Session actions include **Rename with Pi /name** (active session only), using Pi’s native session metadata API.

## TUI controls

- `↑` / `↓` — move through sessions or messages
- `/` — enter filter mode, then type to filter the current list
- `Esc` while filtering — clear/exit the filter; press again to go back or close
- `Backspace` — remove a filter character
- `Enter` — open a session or preview a message
- `s` — star/unstar the selected session or message
- `r` — resume the selected session
- `Esc` — go back or close the finder

Inside a session or result:

- Browse all messages
- Browse agent responses
- Search within that session
- Star/unstar a session or individual message
- Resume a previous session

Bookmarks are stored outside session JSONL files at:

```text
~/.pi/agent/pi-finder/bookmarks.json
```

For the active session, message stars are also mirrored to Pi labels so they appear in `/tree`. Existing pisesh session favorites and manual titles are imported/read automatically; Pi-native `/name` titles take precedence. Session names are read from the latest `session_info` entry, so `/name` edits appear on the next Finder scan.

Pi Finder consolidates the session/message search, bookmark, and picker workflows. Separate `bookmark.ts`, `pisesh`, and `pi-session-search` integrations are disabled to avoid duplicate commands and UIs. Use `/finder` for session search, favorites, message browsing, and resume; use Pi’s standard `/name` command for native session naming.

Reload after installation:

```text
/reload
```
