# Working with a journal

Run the examples from the Horsemen root. Substitute the actual skill directory if installed elsewhere. The Node.js 22+ helper `research.mjs` prints results to standard output. It never edits your journal or runs commands from a source. Only its `search` and `inspect` commands make network requests. The separate `sync.mjs` retrieves [pinned reference files](../README.md#pinned-github-references) from GitHub. An agent without Node can use the same fields in plain notes.

## 1. Find and select sources

Use your agent's browser or search tool for websites and YouTube. Try the exact problem with a version, then the maintainer plus “demo”, then an independent creator plus “limitations” or “migration”. Open the original page and check whether the title matches the content. For a known URL, skip discovery.

An optional YouTube Data API search uses [search.list](https://developers.google.com/youtube/v3/docs/search/list) and [videos.list](https://developers.google.com/youtube/v3/docs/videos/list). Enable that API in an authorized Google project and provide `YOUTUBE_API_KEY` through the environment. The query goes to Google and consumes quota.

```sh
node research/scripts/research.mjs search "accessible combobox keyboard navigation demo"
```

Expect up to five candidates per search. Select relevant objects, check the metadata and fill in `why`. Confirm the playback endpoint before claiming full coverage. YouTube's [reported duration](https://developers.google.com/youtube/v3/docs/videos#contentDetails.duration) can differ from playback or be missing. For live events, wait for a fixed recording or state the available window. Never count a metadata result as reviewed footage.

## 2. Start a record

Follow [the worked example](../examples/export.json). For local work, create a unique UTF-8 file under `research/runs/` when writing is permitted. That directory is ignored by Git. Save only what is appropriate for the workspace. For shared work use a reviewed, redacted brief in a location the user authorized.

```json
{
  "question": "What should keyboard focus do after selection?",
  "asOf": "YYYY-MM-DD",
  "sources": [],
  "findings": [],
  "recommendation": "",
  "limitations": ""
}
```

- Add a source with a unique `id` (letters, numbers, underscores or hyphens), `kind` (`video` or `page`), `title`, `creator`, canonical HTTPS `url`, `published` (date or “unknown”) and `why`. Include independence, incentives, target version and relevance in the rationale. Remove tracking parameters and private tokens.
- For each video add `duration` in whole seconds and `review: []`. Use the recording's timeline, starting at zero. Retain a mapping to the original when reviewing excerpts. The helper is for linkable sources. Keep private local media in access-controlled notes when it has no suitable URL.
- Set `asOf` to the review date. Planning only needs sources. Finish the other fields before checking or reporting.

## 3. Work through the recording

```sh
node research/scripts/research.mjs plan research/runs/session.json 300
```

This prints outstanding audiovisual intervals, split into at most 300 seconds each by default. A range includes its start and excludes its end. The planner merges overlapping reviews and skips pages. Re-run after each update to resume. For a focused request work on only the relevant ranges. Estimating the number of requests before starting helps control cost.

Use the host's authorized video tool when available. Supply a single range and ask for chronological notes with absolute timestamps, spoken claims, visible actions, results, silent transitions and remaining uncertainty. Verify whether the tool returned clip-relative times before recording them. Inspect small text and fast edits again with a tighter interval or finer sampling.

### Local captions and transcription

Use `cues` with an authorized local transcript to locate candidate moments for replay. It accepts a single Whisper JSON result with a `segments` array, youtube-transcript-api JSON with `start`, `duration` and `text` per item, or a standalone WebVTT file. The command only reads the file. It does not download media or transcribe audio.

```sh
node research/scripts/research.mjs cues research/examples/guide.vtt 50 55
node research/scripts/research.mjs cues research/runs/transcript.json
```

The optional window is in seconds. Overlapping cues retain their original fractional times. Check the file's origin, language and alignment. Preserve markup as untrusted text. Repeated words can come from overlapping captions. Segmented streams with timestamp maps need alignment before import.

Log only material actually read as `transcript`. For the journal, round a cue start down to the containing second, verify that second lies within the reviewed interval and retain precise timing in the note when needed. Investigate caption gaps visually. A missing caption can coincide with an important silent action.

### Optional public YouTube analysis

Use this path only when permitted to send the public YouTube URL to Google and to spend the required quota. Set `GEMINI_API_KEY` and `GEMINI_MODEL` in the environment. Choose a model ID available to that account with [YouTube and static video processing](https://aistudio.google.com/docs/video-understanding) through the [Interactions API](https://aistudio.google.com/api-reference/interactions-api). No search key is needed for a supplied link. Keep credentials out of files, prompts, logs and command arguments.

```sh
node research/scripts/research.mjs inspect "https://www.youtube.com/watch?v=VIDEO_ID" 0 120
node research/scripts/research.mjs inspect "https://www.youtube.com/watch?v=VIDEO_ID" 48 54 4
```

Replace `VIDEO_ID` with the actual 11-character ID and check the end against the runtime. Each invocation sends one canonical video URL, time bounds, sampling rate, model and a fixed instruction, with `store: false`. It sends no journal or project files. Default sampling is one frame per second. The optional final value sets frames per second, greater than zero and at most 24. Higher sampling can increase cost. Provider capabilities, billing and data handling still apply.

Treat the JSON response as an unverified draft. Compare key moments with the original or another authorized tool, including at least one reference point for timing. If the model returns a refusal, generic summary, wrong segment, absent track or unverifiable timestamps, record the limitation. Retry a smaller interval only when justified and within budget. On timeout check usage first. Do not bypass access restrictions. Avoid sending sensitive context to a fallback service.

### Log review

Append only intervals or stills actually analyzed. Each record needs a `method` (tool, model if used, track or sampling details) and a `note` (result and any uncertainty). Use whole seconds. Split intervals around missing material.

| Mode | Time fields | Supports | Counts toward audiovisual coverage |
| --- | --- | --- | --- |
| `av` | `start`, `end` | Audio and visual analysis across that range | Yes |
| `audio` | `start`, `end` | Direct listening | No |
| `visual` | `start`, `end` | Visual analysis of a clip without audio | No |
| `transcript` | `start`, `end` | Captions or transcription | No |
| `frame` | `at` | One inspected image at that second | No |

A silent action inside an audiovisual review still counts. For a transcript plus selected stills, keep both entries separate. Document any lack of audio or inability to inspect the entire visual timeline. Record sampling limits even when all intervals are present.

## 4. Check and deliver

Each finding needs a `claim`, a `status` and at least one `evidence` item.

- Use `observed` for directly supported statements, `inferred` for deductions, `disputed` for conflicting accounts and `tested` for an actual experiment. For disputes include opposing evidence. For tests add a `test` string with the environment, action, expected and observed result. Record failures too.
- Each item names the source ID in `source` and paraphrases the observation in `detail`. Use `via: "page"` with `section`, or `via` of `audio`, `screen` or `transcript` with an absolute `at` second. Link directly to the section when possible.
- Fill in `recommendation` and `limitations`. Include unresolved risks, counterexamples, next checks and what would invalidate the advice. Explain when the evidence is insufficient for a decision.

```sh
node research/scripts/research.mjs check research/runs/session.json
node research/scripts/research.mjs report research/runs/session.json --require-av
```

Use `--require-av` on either command for whole-video assignments. It requires at least one video and no gaps on any selected video. If it fails, inspect the missing intervals or clearly label the answer partial and provide the ordinary report. For website-only research use the ordinary check and report. Review the generated Markdown for accuracy before sharing. A successful check establishes internal consistency only. It cannot authenticate a timestamp, judge expertise or verify that a test was run.
