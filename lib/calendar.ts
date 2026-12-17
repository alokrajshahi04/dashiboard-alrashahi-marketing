type CalendarPost = { id: string; headline: string; channel: string; stage: string; date: string };

export function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + 'T00:00:00.000Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function text(value: string) {
  return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n').replace(/[,;]/g, ch => '\\' + ch);
}

// RFC 5545 counts UTF-8 octets, not JavaScript string length.
function fold(line: string) {
  const bytes = new TextEncoder();
  const lines: string[] = [];
  let part = '';
  let size = 0;
  for (const char of line) {
    const units = bytes.encode(char).length;
    if (size + units > 75) { lines.push(part); part = ' '; size = 1; }
    part += char;
    size += units;
  }
  lines.push(part);
  return lines.join('\r\n');
}

export function createCalendar(posts: CalendarPost[], generated = new Date()): string {
  const time = generated.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MarketMate//Content Desk//EN', 'CALSCALE:GREGORIAN'];
  for (const post of posts) {
    if (!validDate(post.date) || !/^[a-zA-Z0-9-]{1,80}$/.test(post.id)) throw new Error('Invalid calendar entry');
    lines.push('BEGIN:VEVENT', 'UID:' + post.id + '@marketmate.invalid', 'DTSTAMP:' + time,
      'DTSTART;VALUE=DATE:' + post.date.replace(/-/g, ''), 'TRANSP:TRANSPARENT',
      'SUMMARY:' + text(post.channel + ': ' + post.headline),
      'DESCRIPTION:' + text(post.stage + ' in MarketMate. Planning only; nothing is posted automatically.'), 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
