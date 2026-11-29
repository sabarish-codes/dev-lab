import express from 'express'
import cors from 'cors'
import { readFileSync } from 'node:fs'

type Order = {
  id: string
  customer: { name: string | null; email: string | null }
  status: string | null
  total: number | string
  itemCount: number
  createdAt: string
}

const orders: Order[] = JSON.parse(readFileSync('data/orders.json', 'utf8'))
const ALLOWED = ['pending', 'paid', 'shipped', 'delivered', 'cancelled']
const FAIL_RATE = 0.1
const MIN_DELAY = 300
const MAX_DELAY = 1500

const app = express()
app.use(cors())
app.use(express.json())

app.get('/health', (_req, res) => {
  res.json({ ok: true })
})

// Slow and flaky on purpose
app.use((_req, res, next) => {
  const delay = MIN_DELAY + Math.random() * (MAX_DELAY - MIN_DELAY)
  setTimeout(() => {
    if (Math.random() < FAIL_RATE) {
      res.status(500).json({ error: 'Internal Server Error' })
      return
    }
    next()
  }, delay)
})

app.get('/orders', (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1)
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20))
  const status = String(req.query.status ?? '').toLowerCase()
  const q = String(req.query.q ?? '').toLowerCase()

  const filtered = orders.filter((o) => {
    if (status && (o.status ?? '').toLowerCase() !== status) return false
    if (q) {
      const hay = `${o.id} ${o.customer.name ?? ''} ${o.customer.email ?? ''}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  const start = (page - 1) * limit
  res.json({
    data: filtered.slice(start, start + limit),
    page,
    limit,
    total: filtered.length,
    totalPages: Math.ceil(filtered.length / limit),
  })
})

app.get('/orders/:id', (req, res) => {
  const order = orders.find((o) => o.id === req.params.id)
  if (!order) {
    res.status(404).json({ error: 'Not found' })
    return
  }
  res.json(order)
})

app.patch('/orders/:id', (req, res) => {
  const order = orders.find((o) => o.id === req.params.id)
  if (!order) {
    res.status(404).json({ error: 'Not found' })
    return
  }
  const status = req.body?.status
  if (!ALLOWED.includes(status)) {
    res.status(400).json({ error: `status must be one of ${ALLOWED.join(', ')}` })
    return
  }
  order.status = status
  res.json(order)
})

app.listen(3001, () => console.log('api on http://localhost:3001'))