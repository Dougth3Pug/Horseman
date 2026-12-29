# Horseman

Use this index to find local source files for coding-agent workflows and GPT training. Paths are relative to this file. When referencing a file from the parent `GitFolders` workspace, include the `Horseman/` prefix, as in `Horseman/nanoGPT/train.py`.

## Project directory

| Local project | What to look here for | Where to start | Upstream |
| --- | --- | --- | --- |
| [gstack](./gstack/) | How a coding agent reviews a change, tests it in a browser, and ships it. | [Overview](./gstack/README.md) · [Code review](./gstack/review/SKILL.md) · [Browser QA](./gstack/qa/SKILL.md) | [garrytan/gstack](https://github.com/garrytan/gstack) |
| [pstack](./cursor-plugins/pstack/) | How Cursor agents divide engineering work and verify their changes. | [Plugin guide](./cursor-plugins/pstack/README.md) · [Skills](./cursor-plugins/pstack/skills/) · [Agent definitions](./cursor-plugins/pstack/agents/) | [cursor/plugins, pstack](https://github.com/cursor/plugins/tree/main/pstack) |
| [nanoGPT](./nanoGPT/) | A compact GPT implementation for studying the model and training loop. The author retains it as a historical reference. | [Overview](./nanoGPT/README.md) · [Model](./nanoGPT/model.py) · [Training loop](./nanoGPT/train.py) · [Example configs](./nanoGPT/config/) | [karpathy/nanoGPT](https://github.com/karpathy/nanoGPT) |
| [nanochat](./nanochat/) | The full path from tokenizer training and pretraining through fine-tuning, evaluation, and chat. | [Overview](./nanochat/README.md) · [End-to-end run](./nanochat/runs/speedrun.sh) · [Stage scripts](./nanochat/scripts/) · [Python package](./nanochat/nanochat/) | [karpathy/nanochat](https://github.com/karpathy/nanochat) |
| [Matt Pocock’s skills](./mattpocock-skills/) | Individual workflows for tasks such as writing a spec, diagnosing a bug, or handing work to another agent. | [Overview](./mattpocock-skills/README.md) · [Engineering skills](./mattpocock-skills/skills/engineering/) · [Productivity skills](./mattpocock-skills/skills/productivity/) | [mattpocock/skills](https://github.com/mattpocock/skills) |

Use the full local path when two projects have a skill with the same name. For example, the two test-driven development guides are [pstack’s TDD skill](./cursor-plugins/pstack/skills/tdd/SKILL.md) and [Matt Pocock’s TDD skill](./mattpocock-skills/skills/engineering/tdd/SKILL.md).

## Updating a reference

Each project has its own shallow Git checkout. For pstack, `cursor-plugins` is the checkout root and `pstack` is the directory selected by sparse checkout. From `Horseman`, use the following commands to update that checkout and get the exact revision to cite in a note.

```powershell
git -C cursor-plugins pull --ff-only
git -C cursor-plugins rev-parse HEAD
```

For another project, replace `cursor-plugins` with `gstack`, `nanoGPT`, `nanochat`, or `mattpocock-skills`.
