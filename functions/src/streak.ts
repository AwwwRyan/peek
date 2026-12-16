// Streak days follow India time: the group lives there, and a "day" should end at local midnight.
export const dayIn = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) // YYYY-MM-DD
export const yesterdayOf = (day: string) => dayIn(new Date(new Date(day + 'T12:00:00+05:30').getTime() - 86_400_000))

/** Streak after posting on `today`: same day keeps it, the day after adds one, any gap restarts at 1. */
export function nextStreak(last: string | null, streak: number, today: string) {
  if (last === today) return Math.max(streak, 1)
  return last === yesterdayOf(today) ? streak + 1 : 1
}
