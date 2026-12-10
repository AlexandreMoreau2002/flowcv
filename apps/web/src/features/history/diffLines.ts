export type DiffLine = { kind: 'same' | 'add' | 'del'; text: string }

// Longest common subsequence diff, line by line (port of diff() in the maquette).
export function diffLines(before: string[], after: string[]): DiffLine[] {
  const n = before.length
  const m = after.length
  const table = Array.from({ length: n + 1 }, () => new Int32Array(m + 1))
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      table[i][j] = before[i] === after[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1])
    }
  }
  const result: DiffLine[] = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (before[i] === after[j]) {
      result.push({ kind: 'same', text: before[i] })
      i++
      j++
    } else if (table[i + 1][j] >= table[i][j + 1]) result.push({ kind: 'del', text: before[i++] })
    else result.push({ kind: 'add', text: after[j++] })
  }
  while (i < n) result.push({ kind: 'del', text: before[i++] })
  while (j < m) result.push({ kind: 'add', text: after[j++] })
  return result
}
