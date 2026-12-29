// Offline, single-recording inputs. Preserve overlapping cues and fractional timestamps.
function seconds(stamp) {
  if (!/^(?:\d{2,}:)?[0-5]\d:[0-5]\d\.\d{3}$/.test(stamp)) {
    throw new Error('Invalid WebVTT timestamp: ' + stamp);
  }
  return stamp.split(':').reduce((n, field) => n * 60 + Number(field), 0);
}

function webvtt(text) {
  if (/^X-TIMESTAMP-MAP=/m.test(text)) {
    throw new Error('Use a single WebVTT file aligned to the original recording, without timestamp maps.');
  }
  const [header, ...blocks] = text.replace(/\r\n?/g, '\n').split(/\n[ \t]*\n+/);
  if (header.includes('-->')) throw new Error('Missing blank line after the WebVTT header');
  const cues = [];
  for (const block of blocks) {
    if (!block.trim() || /^(?:NOTE|STYLE|REGION)(?:\s|$)/.test(block)) continue;
    const lines = block.split('\n');
    if (!lines[0].includes('-->')) lines.shift(); // optional cue ID
    const timing = /^(\S+)[ \t]+-->[ \t]+(\S+)(?:[ \t].*)?$/.exec(lines.shift() ?? '');
    if (!timing || lines.some(line => line.includes('-->'))) throw new Error('Invalid WebVTT cue');
    cues.push({start: seconds(timing[1]), end: seconds(timing[2]), text: lines.join(' ')});
  }
  return cues;
}

export function readCues(input, start = 0, end = Infinity) {
  if (!Number.isFinite(start) || start < 0 || !(end > start)) throw new Error('Invalid cue window');
  const text = input.trim();
  let format, rows;
  if (/^WEBVTT(?:\s|$)/.test(text)) {
    format = 'WebVTT';
    rows = webvtt(text);
  } else {
    const data = JSON.parse(text);
    const snippets = Array.isArray(data);
    format = snippets ? 'YouTube transcript JSON' : 'Whisper JSON';
    rows = snippets ? data.map(r => ({
      start: r?.start, end: Number.isFinite(r?.duration) ? r.start + r.duration : NaN, text: r?.text,
    })) : data?.segments;
  }
  if (!Array.isArray(rows) || !rows.length) throw new Error('Expected a single timestamped transcript');
  const cues = rows.map((r, i) => {
    if (!Number.isFinite(r?.start) || r.start < 0 || !Number.isFinite(r.end) || r.end <= r.start ||
        typeof r.text !== 'string' || !r.text.trim()) throw new Error('Invalid cue ' + (i + 1));
    return { start: r.start, end: r.end, text: r.text.trim() };
  }).filter(r => r.start < end && r.end > start).sort((a, b) => a.start - b.start);
  return { format, status: 'unreviewed transcript', cues };
}
