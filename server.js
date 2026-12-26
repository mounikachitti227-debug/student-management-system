import express from 'express'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

mkdirSync('data', { recursive: true })
const db = new DatabaseSync('data/students.db')
db.exec(`CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL, email TEXT NOT NULL, course TEXT NOT NULL,
  year INTEGER NOT NULL, status TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP
)`)
const app = express()
app.use(express.json())

const list = db.prepare('SELECT * FROM students ORDER BY id DESC')
const find = db.prepare('SELECT * FROM students WHERE id = ?')
const insert = db.prepare('INSERT INTO students (name,email,course,year,status) VALUES (?,?,?,?,?)')
const update = db.prepare('UPDATE students SET name=?,email=?,course=?,year=?,status=? WHERE id=?')
const remove = db.prepare('DELETE FROM students WHERE id=?')

function parseStudent(body) {
  const { name, email, course, year, status } = body ?? {}
  if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || typeof course !== 'string' || !course.trim() || !Number.isInteger(Number(year)) || Number(year) < 1 || Number(year) > 6 || !['Active', 'On leave', 'Graduated'].includes(status)) return null
  return [name.trim().slice(0, 100), email.trim().slice(0, 200), course.trim().slice(0, 100), Number(year), status]
}
app.get('/api/students', (_req, res) => res.json(list.all()))
app.post('/api/students', (req, res) => {
  const values = parseStudent(req.body)
  if (!values) return res.status(400).json({ error: 'Please enter valid student details.' })
  const result = insert.run(...values)
  res.status(201).json(find.get(Number(result.lastInsertRowid)))
})
app.put('/api/students/:id', (req, res) => {
  const id = Number(req.params.id)
  if (!find.get(id)) return res.status(404).json({ error: 'Student not found.' })
  const values = parseStudent(req.body)
  if (!values) return res.status(400).json({ error: 'Please enter valid student details.' })
  update.run(...values, id)
  res.json(find.get(id))
})
app.delete('/api/students/:id', (req, res) => {
  const result = remove.run(Number(req.params.id))
  if (!result.changes) return res.status(404).json({ error: 'Student not found.' })
  res.status(204).end()
})

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(resolve('dist')))
  app.get('/{*path}', (_req, res) => res.sendFile(resolve('dist/index.html')))
} else {
  const { createServer } = await import('vite')
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' })
  app.use(vite.middlewares)
}
const port = Number(process.env.PORT || 5173)
app.listen(port, '127.0.0.1', () => console.log(`Campus Desk running at http://localhost:${port}`))
