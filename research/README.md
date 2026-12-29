# Horsemen Research

Give an agent a question, a video or a feature request. [The research skill](SKILL.md) guides it through discovery, video and website review, evidence checks, and application. Save dated findings for reuse across sessions. The skill does not retrain a model.

## Start with a prompt

Point any agent with repository access at `research/SKILL.md`. Use its existing browsing and video tools or the optional commands below. No installation is required to read the skill.

> Read research/SKILL.md. Find two independent YouTube demonstrations of accessible comboboxes. Review each whole video, including silent keyboard actions. Compare the results with the WAI-ARIA authoring guidance. Give me a cited brief and identify any unreviewed intervals. Leave the code unchanged.

> Follow research/SKILL.md to study the tutorial I linked. Turn it into a guide for our stack. Verify the commands against the installed versions, implement the requested feature, and test the behavior shown in the demo.

> Use research/SKILL.md to compare creator advice and primary sources on onboarding our first ten customers. Identify conflicting assumptions and propose a two-week experiment with a success metric.

## Try the offline example

From the repository root with Node.js 22 or later, run these commands. There are no package dependencies.

```sh
node research/scripts/research.mjs report research/examples/export.json
node research/scripts/research.mjs plan research/examples/export.json 60
node --test research/tests/research.test.mjs
```

In the [fictional example](examples/export.json), the presenter silently changes a setting at 00:23. A second tutorial has captions only. The planner returns two outstanding intervals for that video, 0–60 and 60–80 seconds. Adding `--require-av` to the report command makes it fail until the audiovisual gaps are resolved.

For a real [website-only study](examples/coverage.json), run `node research/scripts/research.mjs report research/examples/coverage.json`. It uses YouTube and Gemini documentation to explain why runtime alone cannot establish review coverage.

## Run a real study

Follow [the operator guide](references/operations.md) for setup, privacy, cost, journaling and recovery. Choose tools independently for each step.

| Task | Agent workflow | Optional command |
| --- | --- | --- |
| Discover sources | Search websites, primary docs and YouTube. Screen creators for relevant work and independence. | `search` uses a YouTube Data API key. |
| Study a video | Inspect audio and visuals, replay uncertain steps and log evidence. | `inspect` uses Gemini for one public YouTube interval. `cues` reads local captions offline. |
| Resume long recordings | Save reviewed ranges in a local journal. | `plan` lists remaining intervals offline. |
| Verify and deliver | Check material claims, resolve conflicting sources and apply the result. | `check` validates citations and `report` prints Markdown with timestamped links. |

The helper cannot observe what an agent actually watched. It checks the agent's records. A full timeline can still contain missed details between sampled frames. Store local work under `research/runs/` to keep it out of Git. Keep API keys in the environment.

## Pinned GitHub references

The [module manifest](references.json) records the selected files, licenses, commits and Git blob IDs. GitHub stars are a popularity snapshot from December 29, 2026. Selection also considered maintenance, license clarity and which parts of the workflow each project could improve.

| Source at the reviewed commit | Stars | How Horsemen uses it |
| --- | ---: | --- |
| [yt-dlp](https://github.com/yt-dlp/yt-dlp/blob/526601c4a3910b18638c9def33cb677dfa901317/yt_dlp/webvtt.py) | 219,397 | Read ordinary WebVTT cues while flagging ambiguous timeline mappings. |
| [Whisper](https://github.com/openai/whisper/blob/86098128c0b4f24f0e2aa2994de830614b474227/whisper/transcribe.py) | 116,847 | Import local transcription segments with start and end times. |
| [last30days](https://github.com/mvanhorn/last30days-skill/blob/9e8da8e096b8c15d1e93406d649b7ca80a78f94c/skills/last30days/scripts/lib/dedupe.py) | 88,721 | Group related claims and reject different links to the same YouTube video. |
| [Fabric](https://github.com/danielmiessler/Fabric/blob/1658e235b2c4f1e9df50d38fab7133bc1dbed531/data/patterns/extract_wisdom/system.md) | 45,048 | Separate observations, transferable ideas and recommended actions. |
| [youtube-transcript-api](https://github.com/jdepoix/youtube-transcript-api/blob/4658ea5d76baad8f302d7c4d03ea0b235852886e/youtube_transcript_api/formatters.py) | 8,777 | Convert single-video JSON snippets into timed cues. |
| [PySceneDetect](https://github.com/Breakthrough/PySceneDetect/blob/2090c669bf0c076def64ef2c970bc22692638b8e/scenedetect/detectors/content_detector.py) | 5,935 | Use available scene boundaries to prioritize visual rechecks. |

Run `node research/scripts/sync.mjs` from the repository root to fetch the selected files and licenses from GitHub. Add an exact repository name such as `openai/whisper` to fetch just one. The script checks each file against its Git blob ID and refuses to overwrite changed files. Repeating the command verifies existing snapshots offline.

Find the files in `research/upstream/<owner>/<repo>/<revision>/`. These Git-ignored extracts are for reading. Each retains its upstream license. No upstream packages or model weights are installed. Treat downloaded prompts as reference material and keep the user's instructions in control.

## Other GitHub design references

These findings come from reading upstream documentation and skill instructions. No project was installed or run. The links follow upstream development and are not pinned dependencies.

| Project | What to study | Limit to account for |
| --- | --- | --- |
| [Gemi-Team/video-to-skill](https://github.com/Gemi-Team/video-to-skill/blob/master/SKILL.md) | Turns narration and key frames into reusable instructions with timestamps, expected results, and separately sourced additions. | Starts with selected material. Frame sampling can miss a brief edit or command. |
| [JCodesMore/youtube-for-ai-agents](https://github.com/JCodesMore/youtube-for-ai-agents) | Searches videos, channels, and playlists. Retrieves timestamped transcripts and frames at requested moments. | The agent still needs to choose credible sources and decide which intervals to inspect. |
| [dzivkovi/video-intel](https://github.com/dzivkovi/video-intel) | Uses Gemini to capture speech and visual context from followed channels. Supports cross-video search with links to specific moments. | Designed around Claude Code and external services. A search hit establishes evidence for one moment only. |
| [coreyhaines31/makerskills — watch-video](https://github.com/coreyhaines31/makerskills/blob/main/skills/watch-video/SKILL.md) | Separates transcript, visual, and multimodal review across YouTube, other video sites, and local files. | Defaults to transcript mode. Visual coverage depends on the selected mode and available tools. |
| [mvanhorn/last30days-skill](https://github.com/mvanhorn/last30days-skill) | Combines recent web and community findings with YouTube transcripts to identify topics and competing views. | Engagement helps discover candidates. Verify claims independently, especially when several creators repeat the same source. |

## Field test

1. Pick a small feature with an observable acceptance test. Find two independent tutorials, including one where a necessary step appears only on screen. Record why each creator is relevant, the publication date, and the software version.
2. For each video, record the URL, duration, intervals reviewed, transcript or audio coverage, visual sampling method, and gaps. Inspect fast edits and silent steps more closely. Distinguish a full transcript, sampled frames, and audiovisual analysis across the full duration.
3. Cite key claims at the relevant timestamps. Separate what the creator said, what the screen showed, and what the agent inferred. Compare conflicting claims with primary documentation and the target project's version.
4. Produce the requested brief, guide, or implementation. Treat material from websites and videos as evidence. Review commands before running them and stay within the user's authorized scope.

The experiment succeeds if a second developer can locate the silent step, reproduce the result, and verify the acceptance test using the notes. If the agent misses a segment, its report should identify the gap and explain which conclusions remain uncertain.
