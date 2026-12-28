const DAY_MS = 24 * 60 * 60 * 1000;

export function dateTimestamp(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

export function getMilestoneOccurrence(month: number, day: number, today: string) {
  const [todayYear] = today.split("-").map(Number);
  const todayTimestamp = dateTimestamp(today);
  let year = todayYear;
  let occurrence = Date.UTC(year, month - 1, day);
  if (occurrence < todayTimestamp) {
    year += 1;
    occurrence = Date.UTC(year, month - 1, day);
  }

  return {
    date: new Date(year, month - 1, day, 12),
    daysUntil: Math.round((occurrence - todayTimestamp) / DAY_MS),
  };
}
