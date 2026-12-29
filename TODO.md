# Horsemen Project TODO List

## Completed
- [x] Restore `cursor-plugins/pstack/` in the README example so it matches the sparse checkout.
- [x] Document how to add and remove references in `CONTRIBUTING.md` so contributors keep the manifest, docs, CI, and ignore rules in sync.
- [x] Extend smoke tests to all five references to catch incorrect revisions and missing files.
- [x] Verify that `.gitignore` covers all five checkouts to keep upstream code out of Horsemen's Git history.
- [x] Use Horsemen consistently and keep manifest names such as `mattpocock-skills` in commands so users can run them as written.

## Research module roadmap

Planning only. See the [implementation plan and new-chat handoff](research/IMPLEMENTATION.md) for the current baseline, sequence and acceptance tests.

- [ ] 1. Add `doctor` so an agent can identify available tools, permissions and missing capabilities.
- [ ] 2. Add optional Google sign-in and read-only access to the user's YouTube playlists.
- [ ] 3. Build a resumable research queue from topics, URLs and playlists. Rank credible, independent sources.
- [ ] 4. Connect authorized local media and public video analysis to timestamped audio, caption and visual review.
- [ ] 5. Orchestrate multi-source studies and produce cited briefs, guides, strategies or implementation plans.
- [ ] 6. Add local knowledge storage and recall so future sessions can reuse and recheck findings.
- [ ] 7. Validate the workflow end to end, including silent steps, partial access and recovery.
- [ ] 8. Optionally expose the tested CLI capabilities through an MCP server.

## Future Improvements
- [ ] Validate README links, local paths, and sync names against `references.json` and the pinned checkouts
- [ ] Add documentation for troubleshooting sync issues
- [ ] Consider adding a `--dry-run` flag to sync.ps1 for previewing changes
