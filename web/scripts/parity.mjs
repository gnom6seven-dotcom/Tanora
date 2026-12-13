// Checks that web/src/localEngine.ts (the in-browser engine) answers exactly like the Python engine.
// 1) From the repo root:  engine/.venv/env/Scripts/python.exe web/scripts/parity_cases.py cases.json
// 2) From web/:          node scripts/parity.mjs ../cases.json
// Verdicts, flags, strings and whole-Rupiah amounts must be identical; other numbers within 1e-9.
import { readFileSync } from 'node:fs'
import { createServer } from 'vite'

const cases = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { triage } = await vite.ssrLoadModule('/src/localEngine.ts')

let bad = 0, checked = 0, worst = 0
function same(a, b, path, name) {
  checked++
  if (typeof a === 'number' && typeof b === 'number') {
    const exact = Number.isInteger(a) && Number.isInteger(b) && !/emc|moisture|rh|temp|rain|weight|shrink/.test(path)
    const diff = Math.abs(a - b) / Math.max(1, Math.abs(a))
    worst = Math.max(worst, exact ? 0 : diff)
    if (exact ? a !== b : diff > 1e-9) return fail(name, path, a, b)
    return
  }
  if (Array.isArray(a) || (a && typeof a === 'object')) {
    if (!b || typeof b !== 'object') return fail(name, path, a, b)
    const keys = new Set([...Object.keys(a), ...Object.keys(b)])
    for (const k of keys) same(a[k], b[k], `${path}.${k}`, name)
    return
  }
  if (a !== b) fail(name, path, a, b)
}
function fail(name, path, py, ts) { if (bad++ < 25) console.log(`MISMATCH ${name} ${path}\n  python: ${JSON.stringify(py)}\n  browser: ${JSON.stringify(ts)}`) }

for (const c of cases) {
  let got
  try { got = triage(c.req, c.payload, 'test') } catch (e) { fail(c.name, '(threw)', 'result', e.message); continue }
  same(c.result, JSON.parse(JSON.stringify(got)), 'result', c.name)
}
await vite.close()
const verdicts = cases.reduce((m, c) => ((m[c.result.verdict] = (m[c.result.verdict] ?? 0) + 1), m), {})
console.log(`${cases.length} cases, ${checked} values compared, ${bad} mismatches, largest float difference ${worst.toExponential(1)}`)
console.log('verdicts covered:', verdicts, 'flips:', cases.filter((c) => c.result.robustness.flip_moisture_pct !== null).length)
process.exit(bad ? 1 : 0)
