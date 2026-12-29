# Horseman

Horseman is a developer’s field guide to coding-agent workflows and GPT training. Browse a guide below, or fetch the same revision locally so your editor or agent can read the source.

## Coding-agent workflows

| What do you want to do? | Where to start |
| --- | --- |
| Diagnose a bug or plan a change | Matt Pocock’s skills cover individual tasks. Start with [diagnosing bugs][matt-debug] or [writing a spec][matt-spec]. |
| Write a failing test | Use [pstack's TDD guide][pstack-tdd] to reproduce a bug with a small regression test. For a new feature, [Matt Pocock's TDD guide][matt-tdd] walks through choosing a test seam and building the behavior one test at a time. |
| Review a change and test it in a browser | gstack’s [code review][gstack-review] and [browser QA][gstack-qa] guides show how to inspect a diff and verify the running application. |
| Divide work among agents and verify the result | pstack’s [first-task guide][pstack-guide] walks through a Cursor workflow. The [agent definitions][pstack-agents] show how it assigns responsibilities. |

## GPT training

| What do you want to do? | Where to start |
| --- | --- |
| Trace a model from tokenizer training to chat | Read nanochat’s [CPU and Apple Silicon example][nanochat-cpu] for a small end-to-end run. Its [speedrun][nanochat-speedrun] targets an eight-H100 GPU node. |
| Study a compact GPT implementation | nanoGPT is a [historical reference][nanogpt-readme]. Read its [model][nanogpt-model] alongside the [training loop][nanogpt-train] to see how a batch becomes a weight update. |

## Try a reference locally

Open a terminal in the checkout containing this README. With Git and PowerShell installed, fetch just the reference you want. For example, to read pstack on Windows, run

```powershell
./sync.ps1 pstack
```

If Windows disables scripts by default, use `powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\sync.ps1 pstack` for that invocation. On macOS or Linux with PowerShell installed, run `pwsh -File ./sync.ps1 pstack`. Then try this prompt in an agent with access to the checkout.

> Read `cursor-plugins/pstack/skills/tdd/SKILL.md`. Using its approach, suggest a first failing test for a CSV importer that drops rows with an empty final field.

You can also pass `gstack`, `mattpocock-skills`, `nanochat`, or `nanoGPT` to the same command. Each uses a local directory of the same name.

Sync fetches source for local reading. To install a workflow in your agent, follow the upstream setup guide for [gstack][gstack-readme], [pstack][pstack-readme], or [Matt Pocock’s skills][matt-readme].

## Updating a reference

Set the project’s `revision` in [references.json](./references.json) to the full upstream commit SHA. Update the matching links in this README, run `./sync.ps1 <project>`, and check that the linked files still exist at that revision.

Sync creates new checkouts at a detached HEAD and stops if it finds local edits. If an existing checkout is on a named branch at a different commit, save your work, then run `git -C <local-directory> switch --detach` before syncing. Your branch still points to its original commit.

Horseman’s own files use the [MIT License](./LICENSE). Each referenced project retains its own license.

[matt-debug]: https://github.com/mattpocock/skills/blob/688f28b1fffc493a91d0d92f4a41ec1a8a853194/skills/engineering/diagnosing-bugs/SKILL.md
[matt-spec]: https://github.com/mattpocock/skills/blob/688f28b1fffc493a91d0d92f4a41ec1a8a853194/skills/engineering/to-spec/SKILL.md
[matt-tdd]: https://github.com/mattpocock/skills/blob/688f28b1fffc493a91d0d92f4a41ec1a8a853194/skills/engineering/tdd/SKILL.md
[matt-readme]: https://github.com/mattpocock/skills/blob/688f28b1fffc493a91d0d92f4a41ec1a8a853194/README.md#installation-30-second-setup
[gstack-review]: https://github.com/garrytan/gstack/blob/8fea5f7335000e7d413e800b10a1062786ccde4e/review/SKILL.md
[gstack-qa]: https://github.com/garrytan/gstack/blob/8fea5f7335000e7d413e800b10a1062786ccde4e/qa/SKILL.md
[gstack-readme]: https://github.com/garrytan/gstack/blob/8fea5f7335000e7d413e800b10a1062786ccde4e/README.md#install
[pstack-guide]: https://github.com/cursor/plugins/blob/200f83121db39557df1aaed3bd11738d6b4f2eff/pstack/docs/guide/README.md
[pstack-agents]: https://github.com/cursor/plugins/tree/200f83121db39557df1aaed3bd11738d6b4f2eff/pstack/agents
[pstack-tdd]: https://github.com/cursor/plugins/blob/200f83121db39557df1aaed3bd11738d6b4f2eff/pstack/skills/tdd/SKILL.md
[pstack-readme]: https://github.com/cursor/plugins/blob/200f83121db39557df1aaed3bd11738d6b4f2eff/pstack/README.md#install
[nanochat-cpu]: https://github.com/karpathy/nanochat/blob/92d63d4e8bb4df75c3b71618f31ddde2378b2bcd/runs/runcpu.sh
[nanochat-speedrun]: https://github.com/karpathy/nanochat/blob/92d63d4e8bb4df75c3b71618f31ddde2378b2bcd/runs/speedrun.sh
[nanogpt-readme]: https://github.com/karpathy/nanoGPT/blob/3adf61e154c3fe3fca428ad6bc3818b27a3b8291/README.md
[nanogpt-model]: https://github.com/karpathy/nanoGPT/blob/3adf61e154c3fe3fca428ad6bc3818b27a3b8291/model.py
[nanogpt-train]: https://github.com/karpathy/nanoGPT/blob/3adf61e154c3fe3fca428ad6bc3818b27a3b8291/train.py
