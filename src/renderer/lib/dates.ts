/** Nova › Type: a date with a time reads YYYY-MM-DD HH:MM, 24-hour. */
export function fullDate(unixTime: number): string {
  const d = new Date(unixTime * 1000)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}
