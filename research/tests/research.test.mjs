import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { check, gaps, plan, report } from '../scripts/journal.mjs';
import { inspect, search } from '../scripts/youtube.mjs';
import { readCues } from '../scripts/cues.mjs';

const fixture = new URL('../examples/export.json', import.meta.url);
const sample = () => JSON.parse(readFileSync(fixture, 'utf8'));
const env = { GEMINI_API_KEY: 'test', GEMINI_MODEL: 'example', YOUTUBE_API_KEY: 'test' };
const url = 'https://www.youtube.com/watch?v=abc_DEF-123';

test('different YouTube URL forms cannot inflate independent evidence', () => {
  const j = sample();
  j.sources[0].url = url;
  j.sources[1].url = 'https://youtu.be/abc_DEF-123?t=52';
  assert.throws(() => check(j), /duplicates a YouTube video/);
});

test('Whisper and YouTube snippets yield the same unreviewed caption timing', () => {
  const whisper = readCues('{"segments":[{"start":0.5,"end":2.25,"text":" Hello","id":1}]}');
  const youtube = readCues('[{"start":0.5,"duration":1.75,"text":"Hello"}]');
  assert.equal(whisper.status, 'unreviewed transcript');
  assert.deepEqual(whisper.cues, [{start: 0.5, end: 2.25, text: 'Hello'}]);
  assert.deepEqual(whisper.cues, youtube.cues);
});

test('WebVTT windows include overlapping cues without clipping or inventing coverage', () => {
  const file = ['\uFEFFWEBVTT', '', 'NOTE comment', '', 'STYLE', '::cue {color:white}', '',
    'cue-1', '00:01.000 --> 00:03.000 align:start', 'one', 'two', '',
    '00:00:02.500 --> 00:00:04.000', 'overlap', '', '00:04.000 --> 00:05.000', 'next'
  ].join('\r\n');
  assert.deepEqual(readCues(file, 2, 4).cues, [
    {start: 1, end: 3, text: 'one two'}, {start: 2.5, end: 4, text: 'overlap'},
  ]);
  assert.deepEqual(readCues(file, 5, 6).cues, []);
});

test('reject malformed timestamps, ambiguous timelines and non-single transcripts', () => {
  for (const raw of ['[]', '[[{"start":1}]]', '[{"text":"x","start":0,"duration":-1}]',
    'WEBVTT\nX-TIMESTAMP-MAP=LOCAL:00:00:00.000,MPEGTS:0\n\n00:01.000 --> 00:02.000\nx',
    'WEBVTT\n\n00:80.000 --> 00:81.000\nx', 'WEBVTT\n\n00:02.000 --> 00:02.000\nx']) {
    assert.throws(() => readCues(raw));
  }
  assert.throws(() => readCues('[]', 4, 3), /window/);
});

test('offline example makes a cited brief and plans the audio/visual work still needed', () => {
  const j = sample();
  assert.match(report(j), /00:00:23/);
  assert.match(report(j), /0 of 80 seconds/);
  assert.throws(() => check(j, true), /guide has audiovisual gaps/);
  assert.deepEqual(plan(j, 60).map(t => [t.source, t.start, t.end]),
    [['guide', 0, 60], ['guide', 60, 80]]);
  j.sources[1].review.push({...j.sources[0].review[0], end: 80});
  check(j, true);
  assert.deepEqual(plan(j), []);
});

test('the planner handles overlap, out-of-order intervals and gaps at both ends', () => {
  const j = sample();
  const s = j.sources[0];
  s.review = [[27, 42], [11, 18], [6, 15], [7, 8], [18, 20]].map(([start, end]) =>
    ({...s.review[0], start, end}));
  assert.deepEqual(gaps(s, 'av'), [[0, 6], [20, 27], [42, 45]]);
  assert.deepEqual(plan(j, 5).filter(t => t.source === 'demo').map(t => [t.start, t.end]),
    [[0, 5], [5, 6], [20, 25], [25, 27], [42, 45]]);
  assert.throws(() => plan(j, 0), /chunk size/);
});

test('a frame supports a single visible moment, captions do not support speech or screen claims', () => {
  const j = sample();
  j.sources[0].review = [j.sources[0].review[1]];
  const evidence = j.findings[0].evidence;
  assert.throws(() => check(j), /screen review at 38/);
  evidence.pop();
  check(j);
  evidence[0].via = 'audio';
  assert.throws(() => check(j), /audio review/);
  for (const via of ['screen', 'audio']) {
    j.findings[0].evidence = [{...j.findings[1].evidence[0], via}];
    assert.throws(() => check(j), /lacks matching/);
  }
});

test('audio-only input cannot close audiovisual gaps and endpoints are exclusive', () => {
  const j = sample();
  j.sources[1].review[0].mode = 'audio';
  const e = j.findings[1].evidence[0];
  e.via = 'audio';
  check(j);
  assert.throws(() => check(j, true), /gaps/);
  j.sources[1].review[0].end = e.at;
  assert.throws(() => check(j), /audio review/);
});

test('a silent recording supports screen evidence and no audio claims', () => {
  const j = sample();
  j.sources[0].review = [{...j.sources[0].review[0], mode: 'visual', end: 45}];
  check(j);
  assert.deepEqual(gaps(j.sources[0], 'av'), [[0, 45]]);
  j.findings[0].evidence[0].via = 'audio';
  assert.throws(() => check(j), /audio review/);
});

test('disputed claims need multiple observations', () => {
  const j = sample();
  j.findings[1].status = 'disputed';
  j.findings[1].evidence.pop();
  assert.throws(() => check(j), /both sides/);
});

test('reject malformed intervals and unsupported evidence', () => {
  for (const [field, value] of [['start', -1], ['start', 30], ['end', 46], ['end', 20.5]]) {
    const j = sample();
    j.sources[0].review[0][field] = value;
    assert.throws(() => plan(j), /interval/);
  }
  const j = sample();
  const finding = j.findings[0];
  finding.status = 'tested';
  assert.throws(() => check(j), /needs test/);
  finding.test = 'Example result';
  finding.evidence[0].at = 45;
  assert.throws(() => check(j), /timestamp/);
  finding.evidence[0].source = 'missing';
  assert.throws(() => check(j), /unknown source/);
  finding.evidence = [];
  assert.throws(() => check(j), /needs evidence/);
  j.sources[1].id = 'demo';
  assert.throws(() => check(j), /duplicate/);
});

test('a page can support a brief but cannot pass a video requirement', () => {
  const j = sample();
  j.sources = j.sources.slice(-1);
  j.findings = j.findings.slice(-1);
  j.findings[0].evidence.shift();
  check(j);
  assert.throws(() => check(j, true), /requires a video/);
  delete j.findings[0].evidence[0].section;
  assert.throws(() => check(j), /needs section/);
});

test('timestamp links are canonical and untrusted titles do not embed HTML or images', () => {
  const j = sample();
  j.sources[0].url = 'https://youtu.be/abc_DEF-123?t=30&list=abc';
  j.sources[0].title = '![click](https://example.org) <img src=x>';
  const text = report(j);
  assert.ok(text.includes(url + '&t=23s'));
  assert.doesNotMatch(text, /!\[click\]|<img/);
  j.sources[0].url = 'javascript:alert(1)';
  assert.throws(() => report(j), /HTTPS/);
});

test('discovery encodes the query and returns duration but no reviewed evidence', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (uri, options) => {
    calls.push(new URL(uri));
    assert.equal(options.headers['x-goog-api-key'], 'test');
    if (calls.length === 1) return Response.json({items: [{id: {videoId: 'abc_DEF-123'}}]});
    return Response.json({items: [{id: 'abc_DEF-123',
      snippet: {title: 'Demo', channelTitle: 'Dev', publishedAt: '2024-02-21T00:00:00Z'},
      contentDetails: {duration: 'PT1H2M3S'}}]});
  });
  const [video] = await search('x & y', env);
  assert.equal(calls[0].searchParams.get('q'), 'x & y');
  assert.equal(calls[1].searchParams.get('id'), 'abc_DEF-123');
  assert.equal(video.duration, 3723);
  assert.equal(video.url, url);
  assert.deepEqual(video.review, []);
});

test('search preserves exact whole days and marks unavailable runtimes as unknown', async t => {
  const items = ['P1D', 'P0D', undefined].map((duration, i) => ({
    id: 'abcdefghij' + i, contentDetails: {duration},
    snippet: {title: 'Demo', channelTitle: 'Dev', publishedAt: '2024-02-21T00:00:00Z'},
  }));
  t.mock.method(globalThis, 'fetch', async uri => Response.json({items:
    uri.includes('/search?') ? items.map(v => ({id: {videoId: v.id}})) : items}));
  assert.deepEqual((await search('test', env)).map(v => v.duration), [86400, null, null]);
});

test('clip analysis sends one bounded request without local context, returns only a draft', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async (uri, options) => {
    assert.equal(new URL(uri).hostname, 'generativelanguage.googleapis.com');
    const {store, input} = JSON.parse(options.body);
    assert.equal(store, false);
    assert.deepEqual(input[0], {type: 'video', uri: url,
      processing: {type: 'static', start_offset: '5s', end_offset: '15s', fps: 2}});
    return Response.json({status: 'completed', steps: [
      {type: 'user_input', content: [{type: 'text', text: 'ignored'}]},
      {type: 'model_output', content: [{type: 'text', text: 'Notes'}]},
    ]});
  });
  const draft = await inspect(url + '&secret=never-send', 5, 15, 2, env);
  assert.equal(draft.status, 'unverified draft');
  assert.equal(draft.notes, 'Notes');
  assert.equal(mock.mock.callCount(), 1);
});

test('unsafe URLs, invalid intervals and missing keys fail before network access', async t => {
  const mock = t.mock.method(globalThis, 'fetch', () => assert.fail('unexpected request'));
  await assert.rejects(inspect('https://youtube.com.example.org/watch?v=abc_DEF-123', 0, 1, 1, env));
  await assert.rejects(inspect(url, 10, 10, 1, env));
  await assert.rejects(inspect(url, 0, 10, 25, env));
  await assert.rejects(search('test', {}), /YOUTUBE_API_KEY/);
  await assert.rejects(inspect(url, 0, 10, 1, {}), /GEMINI_API_KEY/);
  assert.equal(mock.mock.callCount(), 0);
});

test('fail closed on provider errors, incomplete output or missing text', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response('', {status: 429}));
  await assert.rejects(inspect(url, 0, 10, 1, env), /HTTP 429/);
  for (const status of ['in_progress', 'completed']) {
    mock.mock.mockImplementation(async () => Response.json({status, steps: []}));
    await assert.rejects(inspect(url, 0, 10, 1, env), /unreviewed/);
  }
});

test('CLI returns a nonzero exit status and no report when strict review fails', () => {
  const run = (...args) => spawnSync(process.execPath,
    ['scripts/research.mjs', 'report', 'examples/export.json', ...args],
    {cwd: new URL('../', import.meta.url), encoding: 'utf8'});
  assert.equal(run().status, 0);
  const result = run('--require-av');
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /gaps/);
});
