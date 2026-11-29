import { writeFileSync } from 'node:fs'

// Seeded random: same messy data every run
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = rng(42)
const pick = <T>(xs: T[]) => xs[Math.floor(rand() * xs.length)]

const names = ['Asha Rao', 'Liam Chen', 'Maria Gomez', 'Omar Haddad', 'Priya Nair', 'Tom Becker', 'Yuki Tanaka', 'Zoe Adams']
const statuses = ['pending', 'paid', 'shipped', 'delivered', 'cancelled']

const orders: Record<string, unknown>[] = []
for (let i = 1; i <= 500; i++) {
  const name = pick(names)
  const created = new Date(Date.UTC(2026, 0, 1) + Math.floor(rand() * 330) * 86400000)
  orders.push({
    id: `ORD-${1000 + i}`,
    customer: {
      name,
      email: `${name.toLowerCase().replace(' ', '.')}@example.com`,
    },
    status: pick(statuses),
    total: Math.round((10 + rand() * 490) * 100) / 100,
    itemCount: 1 + Math.floor(rand() * 6),
    createdAt: created.toISOString(),
  })
}

// Make it messy
for (const o of orders) {
  const r = rand()
  const c = o.customer as Record<string, unknown>
  if (r < 0.08) c.email = null
  else if (r < 0.12) c.name = null
  else if (r < 0.17) o.total = String(o.total) // number became string
  else if (r < 0.2) o.createdAt = 'not-a-date'
  else if (r < 0.25) o.status = String(o.status).toUpperCase()
  else if (r < 0.27) o.status = null
}
for (let i = 0; i < 15; i++) orders.push({ ...pick(orders) }) // duplicate ids

writeFileSync('data/orders.json', JSON.stringify(orders, null, 2))
console.log(`wrote ${orders.length} orders`)