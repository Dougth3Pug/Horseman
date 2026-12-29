# Contributing to Horsemen

Thank you for your interest in improving Horsemen!

## Adding a New Reference

1. Update `references.json` with the new project:
   ```json
   {
     "name": "project-name",
     "url": "https://github.com/owner/repo.git",
     "path": "project-name",
     "revision": "<40-char-sha>"
   }
   ```
2. Update `README.md`:
   - Add entry in the appropriate table
   - Add link definition at bottom
3. Update `sync.ps1` if new logic is needed (e.g., sparse checkout support)
4. Update `.github/workflows/smoke.yml` to include CI validation for the new reference
5. Add the checkout's `path` from `references.json` to `.gitignore` (e.g., `/project-name/`)

## Removing a Reference

1. Remove entry from `references.json`
2. Remove entry from `README.md` tables and link definitions
3. Back up any local work before deleting the checkout or moving it outside Horsemen
4. Update CI workflow to remove validation job
5. Remove the checkout's directory entry from `.gitignore`

## General Guidelines

- Keep references focused on developer workflows or GPT training
- Prefer established, well-documented projects
- Ensure sync works reliably across Windows/macOS/Linux
- Update `TODO.md` with any new pending items
