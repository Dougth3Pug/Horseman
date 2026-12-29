import { videoId, watchUrl } from './youtube.mjs';

function ensure(condition, message) {
  if (!condition) throw new Error(message);
}

function fields(item, names, label) {
  for (const key of names) {
    ensure(typeof item?.[key] === 'string' && item[key].trim(), label + ' needs ' + key);
  }
}

function validTime(value, duration) {
  return Number.isSafeInteger(value) && value >= 0 && value < duration;
}

// Half-open intervals let adjacent clips share a boundary without double counting.
export function gaps(source, mode) {
  let cursor = 0;
  const missing = [];
  const intervals = source.review.filter(r => r.mode === mode)
    .sort((a, b) => a.start - b.start);
  for (const {start, end} of intervals) {
    if (start > cursor) missing.push([cursor, start]);
    cursor = Math.max(cursor, end);
  }
  if (cursor < source.duration) missing.push([cursor, source.duration]);
  return missing;
}

function validateVideo(source) {
  const {id, duration, review} = source;
  ensure(Number.isSafeInteger(duration) && duration > 0, id + ' needs duration in seconds');
  ensure(Array.isArray(review), id + ' needs a review array');
  for (const [index, r] of review.entries()) {
    const label = id + ' review ' + (index + 1);
    fields(r, ['mode', 'method', 'note'], label);
    if (r.mode === 'frame') {
      ensure(validTime(r.at, duration), label + ' needs a frame time within the video');
    } else {
      ensure(['av', 'transcript', 'audio', 'visual'].includes(r.mode), label + ' has invalid mode');
      ensure(validTime(r.start, duration) && Number.isSafeInteger(r.end) &&
        r.start < r.end && r.end <= duration, label + ' has invalid interval');
    }
  }
}

function indexSources(journal) {
  ensure(Array.isArray(journal?.sources) && journal.sources.length, 'Add at least one source');
  const sources = new Map();
  const videos = new Set();
  for (const s of journal.sources) {
    fields(s, ['id', 'title', 'creator', 'url', 'published', 'why', 'kind'], 'Source');
    ensure(/^[\w-]+$/.test(s.id) && !sources.has(s.id), 'Invalid or duplicate source ID ' + s.id);
    const url = URL.parse(s.url);
    ensure(url?.protocol === 'https:' && !url.username && !url.password, s.id + ' needs a public HTTPS link');
    ensure(['video', 'page'].includes(s.kind), s.id + ' has invalid kind');
    const youtube = videoId(url);
    if (youtube) {
      ensure(s.kind === 'video', s.id + ' is a YouTube video, use kind video');
      ensure(!videos.has(youtube), s.id + ' duplicates a YouTube video. Combine its review entries.');
      videos.add(youtube);
    }
    if (s.kind === 'video') validateVideo(s);
    sources.set(s.id, s);
  }
  return sources;
}

export function plan(journal, chunk = 300) {
  ensure(Number.isSafeInteger(chunk) && chunk > 0, 'Choose a positive whole chunk size in seconds');
  const tasks = [];
  for (const source of indexSources(journal).values()) {
    if (source.kind !== 'video') continue;
    for (const [from, to] of gaps(source, 'av')) {
      for (let start = from; start < to; start += chunk) {
        ensure(tasks.length < 10000, 'Too many clips. Increase the chunk size or check duration.');
        tasks.push({source: source.id, url: source.url, start, end: Math.min(to, start + chunk)});
      }
    }
  }
  return tasks;
}

function validateCitation(e, sources, label) {
  fields(e, ['source', 'via', 'detail'], label);
  const source = sources.get(e.source);
  ensure(source, label + ' cites unknown source ' + e.source);
  if (source.kind === 'page') {
    ensure(e.via === 'page', label + ' needs page evidence');
    fields(e, ['section'], label);
    return;
  }
  ensure(validTime(e.at, source.duration), label + ' needs a timestamp within the video');
  const supported = source.review.some(r => {
    if (r.mode === 'frame') return e.via === 'screen' && r.at === e.at;
    if (e.at < r.start || e.at >= r.end) return false;
    if (r.mode === 'av') return e.via === 'audio' || e.via === 'screen';
    if (r.mode === 'visual') return e.via === 'screen';
    return r.mode === e.via;
  });
  ensure(supported, label + ' lacks matching ' + e.via + ' review at ' + e.at + 's');
}

export function check(journal, requireAV = false) {
  const sources = indexSources(journal);
  fields(journal, ['question', 'asOf', 'recommendation', 'limitations'], 'Journal');
  ensure(Array.isArray(journal.findings) && journal.findings.length, 'Add at least one finding');
  for (const [i, finding] of journal.findings.entries()) {
    const label = 'Finding ' + (i + 1);
    fields(finding, ['claim', 'status'], label);
    ensure(['observed', 'inferred', 'disputed', 'tested'].includes(finding.status),
      label + ' has invalid status');
    if (finding.status === 'tested') fields(finding, ['test'], label);
    ensure(Array.isArray(finding.evidence) && finding.evidence.length, label + ' needs evidence');
    if (finding.status === 'disputed') {
      ensure(finding.evidence.length >= 2, label + ' needs evidence for both sides of the dispute');
    }
    for (const e of finding.evidence) validateCitation(e, sources, label);
  }
  if (requireAV) {
    const videos = [...sources.values()].filter(s => s.kind === 'video');
    ensure(videos.length, 'Full audiovisual review requires a video');
    for (const s of videos) {
      ensure(!gaps(s, 'av').length, s.id + ' has audiovisual gaps. Run plan for missing intervals.');
    }
  }
  return sources;
}

// Source text is untrusted. Render it as inline prose, never active Markdown.
function prose(text) {
  return text.replace(/\s+/g, ' ').replace(/[&<>\\*_[\]~!|#\x60]/g, c => '&#' + c.charCodeAt(0) + ';');
}

function time(sec) {
  return [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, sec % 60]
    .map(n => String(n).padStart(2, '0')).join(':');
}

function link(s, at) {
  const url = new URL(s.url);
  const id = videoId(url);
  const href = id && at !== undefined ? watchUrl(id) + '&t=' + at + 's' : url.href;
  return '[' + prose(s.title) + (at === undefined ? '' : ' at ' + time(at)) + '](<' + href + '>)';
}

function range([start, end]) {
  return time(start) + '–' + time(end);
}

export function report(journal, requireAV = false) {
  const sources = check(journal, requireAV);
  const lines = ['# ' + prose(journal.question), '', 'Reviewed on ' + prose(journal.asOf), '',
    prose(journal.recommendation), '', '## Findings', ''];
  for (const f of journal.findings) {
    lines.push('### ' + prose(f.claim) + ' (' + f.status + ')', '');
    for (const e of f.evidence) {
      const s = sources.get(e.source);
      const locator = s.kind === 'page' ? prose(e.section) : e.via;
      lines.push('- ' + link(s, s.kind === 'video' ? e.at : undefined) + ' • ' +
        locator + ' — ' + prose(e.detail));
    }
    if (f.status === 'tested') lines.push('- Test — ' + prose(f.test));
    lines.push('');
  }
  lines.push('## Limits', '', prose(journal.limitations), '', '## Sources and recorded coverage', '');
  for (const s of sources.values()) {
    lines.push('### ' + link(s), '', prose(s.creator) + ' • ' + prose(s.published), '', prose(s.why), '');
    if (s.kind !== 'video') continue;
    const missing = gaps(s, 'av');
    const remaining = missing.reduce((sum, [start, end]) => sum + end - start, 0);
    lines.push('Audiovisual intervals logged for ' + (s.duration - remaining) + ' of ' +
      s.duration + ' seconds. ' + (missing.length ? 'Gaps — ' + missing.map(range).join(', ') :
        'The log spans the duration. Sampling can miss brief actions.'), '');
    for (const r of s.review) {
      const span = r.mode === 'frame' ? time(r.at) : range([r.start, r.end]);
      lines.push('- ' + span + ' (' + r.mode + ', ' + prose(r.method) + ') — ' + prose(r.note));
    }
    lines.push('');
  }
  return lines.join('\n').trimEnd();
}
