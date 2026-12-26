import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

const blank = { name: '', email: '', course: '', year: 1, status: 'Active' }
const statuses = ['Active', 'On leave', 'Graduated']

async function request(path, options = {}) {
  const response = await fetch(`/api/students${path}`, {
    ...options, headers: { 'Content-Type': 'application/json', ...options.headers },
  })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(body.error || 'Could not complete the request.')
  }
  return response.status === 204 ? null : response.json()
}

function App() {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All statuses')
  const [form, setForm] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  async function load() {
    setLoading(true)
    try { setStudents(await request('')); setError('') }
    catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 3000)
    return () => clearTimeout(timer)
  }, [notice])
  useEffect(() => {
    function onKey(event) { if (event.key === 'Escape' && !busy) { setForm(null); setDeleting(null) } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy])

  const visible = useMemo(() => students.filter((student) => {
    const query = search.trim().toLowerCase()
    return (filter === 'All statuses' || student.status === filter) &&
      [student.name, student.email, student.course].some((value) => value.toLowerCase().includes(query))
  }), [students, search, filter])

  async function save(event) {
    event.preventDefault(); setBusy(true); setError('')
    try {
      const saved = await request(form.id ? `/${form.id}` : '', {
        method: form.id ? 'PUT' : 'POST', body: JSON.stringify(form),
      })
      setStudents((current) => form.id ? current.map((s) => s.id === saved.id ? saved : s) : [saved, ...current])
      setNotice(form.id ? 'Student updated.' : 'Student added.')
      setForm(null)
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  async function removeStudent() {
    setBusy(true); setError('')
    try {
      await request(`/${deleting.id}`, { method: 'DELETE' })
      setStudents((current) => current.filter((s) => s.id !== deleting.id))
      setDeleting(null); setNotice('Student removed.')
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  function field(key, value) { setForm((current) => ({ ...current, [key]: value })) }
  function openForm(student) { setError(''); setForm(student ? { ...student } : { ...blank }) }

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="logo" href="#overview"><span className="logo-mark">C</span><span>Campus Desk<small>Academic workspace</small></span></a>
      <div className="side-label">WORKSPACE</div>
      <nav><a className="selected" href="#overview"><span>◫</span> Overview</a><a href="#records"><span>▤</span> Student records</a></nav>
      <div className="side-bottom">Student administration<br /><small>Campus Desk · 2026</small></div>
    </aside>
    <main id="overview">
      <div className="topline"><span>Academic workspace / Overview</span><span className="avatar">CD</span></div>
      <div className="page-heading"><div><p className="eyebrow">STUDENT ADMINISTRATION</p><h1>Student overview</h1><p>Manage student records, courses, and enrollment status.</p></div><button className="primary" onClick={() => openForm()}>＋ Add student</button></div>
      <section className="stats" aria-label="Student statistics">
        {[['Total students', students.length, 'All records'], ['Active students', students.filter((s) => s.status === 'Active').length, 'Currently enrolled'], ['Graduated', students.filter((s) => s.status === 'Graduated').length, 'Completed studies']].map(([label, value, detail], index) =>
          <article className="stat" key={label}><span className={`stat-icon icon-${index}`}>{['◉', '✓', '◇'][index]}</span><p>{label}</p><strong>{value}</strong><small>{detail}</small></article>)}
      </section>
      <section className="records" id="records">
        <div className="records-head"><div><p className="eyebrow">DIRECTORY</p><h2>Student records</h2></div><span className="record-count">{visible.length} records</span></div>
        <div className="toolbar"><input type="search" placeholder="Search name, email or course" aria-label="Search students" value={search} onChange={(e) => setSearch(e.target.value)} /><select aria-label="Filter by status" value={filter} onChange={(e) => setFilter(e.target.value)}>{['All statuses', ...statuses].map((s) => <option key={s}>{s}</option>)}</select></div>
        {error && !form && !deleting && <p className="error" role="alert">{error} <button onClick={load}>Retry</button></p>}
        {loading ? <p className="empty">Loading students…</p> : visible.length === 0 ? <div className="empty"><span>▤</span><h3>{students.length ? 'No matching records' : 'No students yet'}</h3><p>{students.length ? 'Try changing your search or filter.' : 'Add your first student to start the directory.'}</p>{!students.length && <button className="primary" onClick={() => openForm()}>Add student</button>}</div> : <div className="table-wrap"><table><thead><tr><th>Student</th><th>Course</th><th>Year</th><th>Status</th><th>Actions</th></tr></thead><tbody>{visible.map((s) => <tr key={s.id}><td><div className="student-cell"><span className="initial">{s.name.charAt(0).toUpperCase()}</span><div><strong>{s.name}</strong><small>{s.email}</small></div></div></td><td>{s.course}</td><td>Year {s.year}</td><td><span className={`badge ${s.status.toLowerCase().replace(' ', '-')}`}>{s.status}</span></td><td><div className="actions"><button onClick={() => openForm(s)}>Edit</button><button className="danger-link" onClick={() => { setError(''); setDeleting(s) }}>Delete</button></div></td></tr>)}</tbody></table></div>}
      </section>
    </main>
    {(form || deleting) && <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) { setForm(null); setDeleting(null) } }}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-head"><h2 id="modal-title">{form ? (form.id ? 'Edit student' : 'Add student') : 'Delete student?'}</h2><button className="close" aria-label="Close dialog" disabled={busy} onClick={() => { setForm(null); setDeleting(null); setError('') }}>×</button></div>
        {form ? <form onSubmit={save}>
          <label>Full name<input autoFocus required maxLength={100} value={form.name} onChange={(e) => field('name', e.target.value)} /></label>
          <label>Email address<input type="email" required maxLength={200} value={form.email} onChange={(e) => field('email', e.target.value)} /></label>
          <label>Course<input required maxLength={100} value={form.course} onChange={(e) => field('course', e.target.value)} /></label>
          <div className="form-row"><label>Year<select value={form.year} onChange={(e) => field('year', Number(e.target.value))}>{[1, 2, 3, 4, 5, 6].map((y) => <option key={y} value={y}>Year {y}</option>)}</select></label><label>Status<select value={form.status} onChange={(e) => field('status', e.target.value)}>{statuses.map((s) => <option key={s}>{s}</option>)}</select></label></div>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="modal-actions"><button type="button" onClick={() => setForm(null)} disabled={busy}>Cancel</button><button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save student'}</button></div>
        </form> : <><p>Remove {deleting.name} from the directory? This cannot be undone.</p>{error && <p className="error" role="alert">{error}</p>}<div className="modal-actions"><button onClick={() => setDeleting(null)} disabled={busy}>Cancel</button><button className="primary danger" onClick={removeStudent} disabled={busy}>{busy ? 'Deleting…' : 'Delete student'}</button></div></>}
      </section>
    </div>}
    {notice && <div className="toast" role="status">{notice}</div>}
  </div>
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>)
