import { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard, Users, ClipboardCheck, BookOpen, Bot, LogOut,
  Plus, Search, Pencil, Trash2, ExternalLink, CheckCircle2, Clock3,
  Sparkles, Menu, X, RefreshCw
} from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function App() {
  const [token, setToken] = useState(localStorage.getItem('onboard_token') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('onboard_user') || 'null'));
  const [tab, setTab] = useState('Dashboard');
  const [mobileNav, setMobileNav] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [loginMode, setLoginMode] = useState('login');

  const [dashboard, setDashboard] = useState({ employees: 0, totalTasks: 0, completedTasks: 0, pendingTasks: 0, progress: 0, recentTasks: [] });
  const [employees, setEmployees] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [resources, setResources] = useState([]);

  const [employeeForm, setEmployeeForm] = useState({ name: '', email: '', department: '', position: '' });
  const [taskForm, setTaskForm] = useState({ title: '', description: '', employeeId: '', dueDate: '' });
  const [resourceForm, setResourceForm] = useState({ title: '', category: 'Policies', description: '', url: '' });
  const [editingTask, setEditingTask] = useState('');
  const [editingResource, setEditingResource] = useState('');
  const [resourceSearch, setResourceSearch] = useState('');
  const [resourceCategory, setResourceCategory] = useState('All');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [sources, setSources] = useState([]);

  async function api(path, options = {}) {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {})
      }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || 'Request failed.');
    return data;
  }

  function flash(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 3200);
  }

  async function loadAll() {
    if (!token) return;
    setBusy(true);
    try {
      const [d, e, t, r] = await Promise.all([
        api('/dashboard'), api('/employees'), api('/checklists'), api('/resources')
      ]);
      setDashboard(d);
      setEmployees(e);
      setTasks(t);
      setResources(r);
    } catch (error) {
      flash(error.message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => { loadAll(); }, [token]);

  async function authenticate(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = loginMode === 'login'
      ? { email: form.get('email'), password: form.get('password') }
      : { name: form.get('name'), email: form.get('email'), password: form.get('password') };
    try {
      const data = await fetch(`${API}/auth/${loginMode === 'login' ? 'login' : 'register'}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      }).then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Authentication failed.');
        return result;
      });
      localStorage.setItem('onboard_token', data.token);
      localStorage.setItem('onboard_user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
    } catch (error) { flash(error.message); }
  }

  function logout() {
    localStorage.removeItem('onboard_token');
    localStorage.removeItem('onboard_user');
    setToken('');
    setUser(null);
  }

  async function saveEmployee(event) {
    event.preventDefault();
    try {
      await api('/employees', { method: 'POST', body: JSON.stringify(employeeForm) });
      setEmployeeForm({ name: '', email: '', department: '', position: '' });
      await loadAll();
      flash('Employee added successfully.');
    } catch (error) { flash(error.message); }
  }

  async function saveTask(event) {
    event.preventDefault();
    try {
      if (editingTask) {
        await api(`/checklists/${editingTask}`, { method: 'PATCH', body: JSON.stringify(taskForm) });
        flash('Checklist task updated.');
      } else {
        await api('/checklists', { method: 'POST', body: JSON.stringify(taskForm) });
        flash('Checklist task added.');
      }
      setTaskForm({ title: '', description: '', employeeId: '', dueDate: '' });
      setEditingTask('');
      await loadAll();
    } catch (error) { flash(error.message); }
  }

  function startEditTask(task) {
    setEditingTask(task._id);
    setTaskForm({
      title: task.title || '', description: task.description || '',
      employeeId: task.employeeId?._id || task.employeeId || '',
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : ''
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function toggleTask(task) {
    try {
      await api(`/checklists/${task._id}`, { method: 'PATCH', body: JSON.stringify({ completed: !task.completed }) });
      await loadAll();
    } catch (error) { flash(error.message); }
  }

  async function deleteTask(id) {
    if (!window.confirm('Delete this checklist task?')) return;
    try { await api(`/checklists/${id}`, { method: 'DELETE' }); await loadAll(); flash('Task deleted.'); }
    catch (error) { flash(error.message); }
  }

  async function saveResource(event) {
    event.preventDefault();
    try {
      if (editingResource) {
        await api(`/resources/${editingResource}`, { method: 'PUT', body: JSON.stringify(resourceForm) });
        flash('Resource updated.');
      } else {
        await api('/resources', { method: 'POST', body: JSON.stringify(resourceForm) });
        flash('Resource added.');
      }
      setResourceForm({ title: '', category: 'Policies', description: '', url: '' });
      setEditingResource('');
      await loadAll();
    } catch (error) { flash(error.message); }
  }

  function startEditResource(resource) {
    setEditingResource(resource._id);
    setResourceForm({ title: resource.title, category: resource.category, description: resource.description || '', url: resource.url });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function deleteResource(id) {
    if (!window.confirm('Delete this resource?')) return;
    try { await api(`/resources/${id}`, { method: 'DELETE' }); await loadAll(); flash('Resource deleted.'); }
    catch (error) { flash(error.message); }
  }

  async function askAI(event) {
    event.preventDefault();
    setBusy(true); setAnswer(''); setSources([]);
    try {
      const data = await api('/ai/ask', { method: 'POST', body: JSON.stringify({ question }) });
      setAnswer(data.answer);
      setSources(data.sources || []);
    } catch (error) { setAnswer(error.message); }
    finally { setBusy(false); }
  }

  const categories = useMemo(() => ['All', ...new Set(resources.map(item => item.category))], [resources]);
  const filteredResources = resources.filter(item =>
    (resourceCategory === 'All' || item.category === resourceCategory) &&
    `${item.title} ${item.description || ''}`.toLowerCase().includes(resourceSearch.toLowerCase())
  );

  if (!token) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="brand-mark"><Sparkles size={22} /></div>
          <p className="eyebrow">PEOPLE OPERATIONS</p>
          <h1>Employee Onboarding</h1>
          <p className="muted">A simpler way to welcome, guide and support every new teammate.</p>
          <form onSubmit={authenticate} className="form-stack">
            {loginMode === 'register' && <label>Full name<input name="name" placeholder="Your name" required /></label>}
            <label>Email address<input name="email" type="email" placeholder="name@company.com" required /></label>
            <label>Password<input name="password" type="password" minLength="8" placeholder="At least 8 characters" required /></label>
            <button className="primary wide" type="submit">{loginMode === 'login' ? 'Sign in' : 'Create account'}</button>
          </form>
          <p className="switch-auth">
            {loginMode === 'login' ? 'New to the workspace?' : 'Already have an account?'}
            <button onClick={() => setLoginMode(loginMode === 'login' ? 'register' : 'login')}>{loginMode === 'login' ? 'Create account' : 'Sign in'}</button>
          </p>
          <p className="login-hint">Demo: admin@example.com / Onboard123! (run backend seed first)</p>
        </div>
        {notice && <div className="toast">{notice}</div>}
      </div>
    );
  }

  const nav = [
    { label: 'Dashboard', icon: LayoutDashboard },
    { label: 'Employees', icon: Users },
    { label: 'Checklists', icon: ClipboardCheck },
    { label: 'Resources', icon: BookOpen },
    { label: 'AI Handbook', icon: Bot }
  ];

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'show' : ''}`}>
        <div className="brand"><div className="brand-mark"><Sparkles size={19} /></div><div><b>Onboardly</b><small>PEOPLE WORKSPACE</small></div></div>
        <div className="nav-caption">WORKSPACE</div>
        <nav>
          {nav.map(item => {
            const Icon = item.icon;
            return <button key={item.label} className={`nav-item ${tab === item.label ? 'active' : ''}`} onClick={() => { setTab(item.label); setMobileNav(false); }}>
              <Icon size={18} /><span>{item.label}</span>
              {item.label === 'Checklists' && <span className="nav-count">{dashboard.pendingTasks}</span>}
            </button>;
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="profile"><div className="avatar">{(user?.name || 'U').slice(0, 1).toUpperCase()}</div><div><b>{user?.name || 'User'}</b><small>{user?.role || 'Team member'}</small></div></div>
          <button className="logout" onClick={logout}><LogOut size={17} /> Sign out</button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMobileNav(!mobileNav)}>{mobileNav ? <X /> : <Menu />}</button>
          <div><span className="breadcrumb">Workspace /</span><b>{tab}</b></div>
          <div className="top-actions"><span className="status-dot"></span><span>Workspace active</span><button className="icon-button" onClick={loadAll} title="Refresh"><RefreshCw size={17} /></button></div>
        </header>

        <div className="page-content">
          {notice && <div className="toast inline-toast">{notice}</div>}
          {tab === 'Dashboard' && <>
            <div className="page-heading"><div><p className="eyebrow">OVERVIEW</p><h1>Good to see you, {user?.name?.split(' ')[0] || 'there'}.</h1><p className="muted">Here is what's happening with your onboarding workspace.</p></div><button className="secondary" onClick={loadAll}><RefreshCw size={16} /> Refresh data</button></div>
            <div className="stats-grid">
              <StatCard label="Total employees" value={dashboard.employees} icon={<Users />} tone="blue" foot="People in your workspace" />
              <StatCard label="Total tasks" value={dashboard.totalTasks} icon={<ClipboardCheck />} tone="violet" foot="Across all employees" />
              <StatCard label="Completed" value={dashboard.completedTasks} icon={<CheckCircle2 />} tone="green" foot="Tasks finished" />
              <StatCard label="Pending" value={dashboard.pendingTasks} icon={<Clock3 />} tone="orange" foot="Still to be completed" />
            </div>
            <div className="content-grid">
              <section className="panel progress-panel">
                <div className="section-head"><div><p className="eyebrow">TEAM PROGRESS</p><h2>Onboarding completion</h2></div><span className="progress-number">{dashboard.progress}%</span></div>
                <div className="progress-track"><div className="progress-fill" style={{ width: `${dashboard.progress}%` }} /></div>
                <div className="progress-meta"><span>{dashboard.completedTasks} completed</span><span>{dashboard.pendingTasks} remaining</span></div>
                <div className="progress-note"><Sparkles size={17} /> Keep every new teammate moving forward, one task at a time.</div>
              </section>
              <section className="panel recent-panel">
                <div className="section-head"><div><p className="eyebrow">LATEST UPDATES</p><h2>Recent checklist activity</h2></div><button className="text-button" onClick={() => setTab('Checklists')}>View all</button></div>
                {dashboard.recentTasks?.length ? dashboard.recentTasks.map(task => <div className="recent-row" key={task._id}><span className={`mini-status ${task.completed ? 'done' : ''}`}>{task.completed ? <CheckCircle2 size={15} /> : <Clock3 size={15} />}</span><div><b>{task.title}</b><small>{task.employeeId?.name || 'Employee'} · {task.completed ? 'Completed' : 'Pending'}</small></div></div>) : <Empty text="No checklist activity yet." />}
              </section>
            </div>
          </>}

          {tab === 'Employees' && <>
            <PageHeading eyebrow="PEOPLE DIRECTORY" title="Employees" subtitle="Add and manage the people joining your team." />
            <section className="panel form-panel"><h2>Add an employee</h2><form className="form-grid" onSubmit={saveEmployee}>
              <Field label="Full name"><input value={employeeForm.name} onChange={e => setEmployeeForm({ ...employeeForm, name: e.target.value })} required placeholder="Employee name" /></Field>
              <Field label="Work email"><input type="email" value={employeeForm.email} onChange={e => setEmployeeForm({ ...employeeForm, email: e.target.value })} required placeholder="employee@company.com" /></Field>
              <Field label="Department"><input value={employeeForm.department} onChange={e => setEmployeeForm({ ...employeeForm, department: e.target.value })} placeholder="Engineering" /></Field>
              <Field label="Position"><input value={employeeForm.position} onChange={e => setEmployeeForm({ ...employeeForm, position: e.target.value })} placeholder="Software Engineer" /></Field>
              <div className="form-actions"><button className="primary"><Plus size={16} /> Add employee</button></div>
            </form></section>
            <section className="panel"><div className="section-head"><h2>Team members <span className="sub-count">{employees.length}</span></h2></div>
              <div className="table-wrap"><table><thead><tr><th>EMPLOYEE</th><th>DEPARTMENT</th><th>POSITION</th><th>STATUS</th></tr></thead><tbody>
                {employees.map(person => <tr key={person._id}><td><div className="person-cell"><div className="avatar soft">{person.name.slice(0,1).toUpperCase()}</div><div><b>{person.name}</b><small>{person.email}</small></div></div></td><td>{person.department}</td><td>{person.position}</td><td><span className="badge green">{person.status}</span></td></tr>)}
              </tbody></table>{!employees.length && <Empty text="No employees yet. Add your first employee above." />}</div>
            </section>
          </>}

          {tab === 'Checklists' && <>
            <PageHeading eyebrow="ONBOARDING WORKFLOW" title="Checklists" subtitle="Create tasks, assign owners and track every onboarding step." />
            <section className="panel form-panel">
              <div className="section-head"><h2>{editingTask ? 'Edit checklist task' : 'Create a task'}</h2>{editingTask && <button className="text-button" onClick={() => { setEditingTask(''); setTaskForm({ title: '', description: '', employeeId: '', dueDate: '' }); }}>Cancel edit</button>}</div>
              <form className="form-grid" onSubmit={saveTask}>
                <Field label="Task title"><input value={taskForm.title} onChange={e => setTaskForm({ ...taskForm, title: e.target.value })} required placeholder="e.g. Complete HR documents" /></Field>
                <Field label="Assign to employee"><select value={taskForm.employeeId} onChange={e => setTaskForm({ ...taskForm, employeeId: e.target.value })} required><option value="">Select employee</option>{employees.map(person => <option value={person._id} key={person._id}>{person.name}</option>)}</select></Field>
                <Field label="Description"><input value={taskForm.description} onChange={e => setTaskForm({ ...taskForm, description: e.target.value })} placeholder="Add task details" /></Field>
                <Field label="Due date"><input type="date" value={taskForm.dueDate} onChange={e => setTaskForm({ ...taskForm, dueDate: e.target.value })} /></Field>
                <div className="form-actions"><button className="primary"><Plus size={16} /> {editingTask ? 'Save changes' : 'Add task'}</button></div>
              </form>
            </section>
            <section className="panel"><div className="section-head"><div><h2>All onboarding tasks</h2><p className="muted small">{tasks.length} tasks in total</p></div><div className="legend"><span><i className="legend-dot green-dot"></i> Completed</span><span><i className="legend-dot orange-dot"></i> Pending</span></div></div>
              <div className="task-list">{tasks.map(task => <div className={`task-row ${task.completed ? 'task-complete' : ''}`} key={task._id}>
                <button className={`check-toggle ${task.completed ? 'checked' : ''}`} onClick={() => toggleTask(task)} aria-label="Toggle completion">{task.completed && <CheckCircle2 size={18} />}</button>
                <div className="task-main"><b>{task.title}</b><p>{task.description || 'No description provided.'}</p><div className="task-meta"><span>{task.employeeId?.name || 'Employee not found'}</span>{task.dueDate && <span>Due {new Date(task.dueDate).toLocaleDateString()}</span>}<span className={`badge ${task.completed ? 'green' : 'orange'}`}>{task.completed ? 'Completed' : 'Pending'}</span></div></div>
                <div className="row-actions"><button className="icon-button" onClick={() => startEditTask(task)} title="Edit"><Pencil size={16} /></button><button className="icon-button danger" onClick={() => deleteTask(task._id)} title="Delete"><Trash2 size={16} /></button></div>
              </div>)}{!tasks.length && <Empty text="No tasks yet. Create your first onboarding task above." />}</div>
            </section>
          </>}

          {tab === 'Resources' && <>
            <PageHeading eyebrow="KNOWLEDGE LIBRARY" title="Resources" subtitle="Keep important onboarding documents and links in one place." />
            <section className="panel form-panel"><div className="section-head"><h2>{editingResource ? 'Edit resource' : 'Add a resource'}</h2>{editingResource && <button className="text-button" onClick={() => { setEditingResource(''); setResourceForm({ title: '', category: 'Policies', description: '', url: '' }); }}>Cancel edit</button>}</div>
              <form className="form-grid" onSubmit={saveResource}>
                <Field label="Resource title"><input value={resourceForm.title} onChange={e => setResourceForm({ ...resourceForm, title: e.target.value })} required placeholder="Employee handbook" /></Field>
                <Field label="Category"><select value={resourceForm.category} onChange={e => setResourceForm({ ...resourceForm, category: e.target.value })}><option>Policies</option><option>IT</option><option>Benefits</option><option>Training</option><option>Other</option></select></Field>
                <Field label="Resource URL"><input type="url" value={resourceForm.url} onChange={e => setResourceForm({ ...resourceForm, url: e.target.value })} required placeholder="https://..." /></Field>
                <Field label="Description"><input value={resourceForm.description} onChange={e => setResourceForm({ ...resourceForm, description: e.target.value })} placeholder="Short description" /></Field>
                <div className="form-actions"><button className="primary"><Plus size={16} /> {editingResource ? 'Save resource' : 'Add resource'}</button></div>
              </form>
            </section>
            <section className="panel"><div className="resource-tools"><div className="search-box"><Search size={17} /><input value={resourceSearch} onChange={e => setResourceSearch(e.target.value)} placeholder="Search resources..." /></div><select value={resourceCategory} onChange={e => setResourceCategory(e.target.value)}>{categories.map(category => <option key={category}>{category}</option>)}</select></div>
              <div className="resource-grid">{filteredResources.map(resource => <article className="resource-card" key={resource._id}><div className="resource-icon"><BookOpen size={20} /></div><span className="category-label">{resource.category}</span><h3>{resource.title}</h3><p>{resource.description || 'Helpful onboarding information.'}</p><div className="resource-card-actions"><a href={resource.url} target="_blank" rel="noreferrer">Open resource <ExternalLink size={14} /></a><div><button className="icon-button" onClick={() => startEditResource(resource)} title="Edit"><Pencil size={15} /></button><button className="icon-button danger" onClick={() => deleteResource(resource._id)} title="Delete"><Trash2 size={15} /></button></div></div></article>)}</div>
              {!filteredResources.length && <Empty text="No matching resources. Try another search or add a resource." />}
            </section>
          </>}

          {tab === 'AI Handbook' && <>
            <PageHeading eyebrow="GEMINI + PINECONE" title="AI Handbook Assistant" subtitle="Ask questions and get answers grounded in your indexed handbook documents." />
            <section className="ai-card">
              <div className="ai-heading"><div className="ai-orb"><Sparkles size={24} /></div><div><h2>How can I help you today?</h2><p>Answers are generated from your indexed employee handbook.</p></div></div>
              <div className="suggestions">{['What are the standard working hours?', 'How do I request leave?', 'Which documents are needed for onboarding?', 'Who should I contact for IT support?'].map(item => <button key={item} onClick={() => setQuestion(item)}>{item}</button>)}</div>
              <form onSubmit={askAI} className="ask-form"><textarea value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask about leave, working hours, onboarding documents..." required rows="3" /><button className="primary" disabled={busy || !question.trim()}>{busy ? 'Searching handbook...' : 'Ask handbook'} <Sparkles size={16} /></button></form>
              {answer && <div className="answer-box"><div className="answer-title"><Sparkles size={17} /> <b>Handbook answer</b></div><p>{answer}</p>{sources.length > 0 && <div className="source-list">Sources: {sources.join(', ')}</div>}</div>}
            </section>
          </>}
          <footer>Employee Onboarding Assistant <span>·</span> Keep every first day a great one.</footer>
        </div>
      </main>
      {busy && <div className="loading-pill"><span className="spinner"></span> Working...</div>}
    </div>
  );
}

function StatCard({ label, value, icon, tone, foot }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><p>{label}</p><strong>{value}</strong><small>{foot}</small></div>;
}
function PageHeading({ eyebrow, title, subtitle }) {
  return <div className="page-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="muted">{subtitle}</p></div></div>;
}
function Field({ label, children }) { return <label className="field">{label}{children}</label>; }
function Empty({ text }) { return <div className="empty-state"><div className="empty-icon"><BookOpen size={20} /></div><p>{text}</p></div>; }

export default App;
