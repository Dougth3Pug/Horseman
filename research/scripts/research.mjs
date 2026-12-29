import { readFileSync } from 'node:fs';
import { check, plan, report } from './journal.mjs';
import { inspect, search } from './youtube.mjs';
import { readCues } from './cues.mjs';

const usage = [
  'node research/scripts/research.mjs <command> ...',
  '  plan JOURNAL.json [chunkSeconds]        List remaining audiovisual intervals',
  '  check JOURNAL.json [--require-av]       Validate evidence and citations',
  '  report JOURNAL.json [--require-av]      Print a Markdown brief',
  '  cues FILE [START END]                   Read local Whisper / YouTube JSON or WebVTT',
  '  search "query"                          YouTube Data API, up to five candidates',
  '  inspect YOUTUBE_URL START END [fps]     Gemini, one clip in whole seconds',
].join('\n');

function number(value) {
  if (!value?.trim()) throw new Error('Expected a number');
  return Number(value);
}

async function run([command, arg, ...args]) {
  if (!command || command === '--help') return usage;
  if (!arg) throw new Error(usage);
  if (command === 'cues' && [0, 2].includes(args.length)) {
    return readCues(readFileSync(arg, 'utf8'), ...args.map(number));
  }
  if (command === 'search' && !args.length) return search(arg);
  if (command === 'inspect' && [2, 3].includes(args.length)) {
    return inspect(arg, ...args.map(number));
  }
  if (!['plan', 'check', 'report'].includes(command) || args.length > 1) throw new Error(usage);
  const journal = JSON.parse(readFileSync(arg, 'utf8').replace(/^\uFEFF/, ''));
  if (command === 'plan') return plan(journal, args.length ? number(args[0]) : undefined);
  if (args.length && args[0] !== '--require-av') throw new Error(usage);
  const strict = args.length === 1;
  if (command === 'report') return report(journal, strict);
  check(journal, strict);
  return 'Journal and citations are consistent.' +
    (strict ? ' Audiovisual intervals span each video.' : '') +
    ' Content accuracy and actual viewing require independent review.';
}

try {
  const result = await run(process.argv.slice(2));
  console.log(typeof result === 'string' ? result : JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
