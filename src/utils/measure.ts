export function feet(value: number) {
  const inches = Math.round(Math.abs(value) * 12)
  return `${value < 0 ? '−' : ''}${Math.floor(inches / 12)}′ ${inches % 12}″`
}
export function parseFeet(value: string): number | undefined {
  const input = value.trim().replaceAll('−', '-')
  if (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(input)) return Number(input)
  const match = input.match(/^([+-])?\s*(?:(\d+(?:\.\d+)?)\s*(?:′|'|feet|foot|ft))?\s*(?:(\d+(?:\.\d+)?)\s*(?:″|"|inches|inch|in))?$/i)
  if (!match || !(match[2] || match[3])) return
  return (match[1] === '-' ? -1 : 1) * (Number(match[2] || 0) + Number(match[3] || 0) / 12)
}
export const number = (value: number) => new Intl.NumberFormat('en-IN', {maximumFractionDigits: 2}).format(value)
