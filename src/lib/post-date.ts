export function publishTime(value: string) {
  const iso = value.trim().replace(' ', 'T');
  if (!iso) return Infinity;
  // Hexo uses Asia/Taipei for timestamps that omit a zone.
  const time = Date.parse(iso.length === 10 ? iso + 'T00:00:00+08:00'
    : /(?:Z|[+-]\d{2}:?\d{2})$/i.test(iso) ? iso : iso + '+08:00');
  return Number.isFinite(time) ? time : Infinity;
}
