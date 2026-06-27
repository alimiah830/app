import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import './App.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [tab, setTab] = useState('dashboard');
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  const loadSummary = useCallback(async () => {
    try {
      const { data } = await api.get('/dashboard/summary');
      setSummary(data);
    } catch {
      /* ignore on dashboard */
    }
  }, []);

  useEffect(() => {
    if (user) loadSummary();
  }, [user, loadSummary]);

  if (!user) {
    return <LoginScreen onLogin={(u, token) => {
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(u));
      setUser(u);
    }} />;
  }

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>Travel Agency System</h1>
          <p className="subtitle">Welcome, {user.name} ({user.role})</p>
        </div>
        <button className="btn btn-secondary" onClick={handleLogout}>Logout</button>
      </header>

      {error && <div className="alert alert-error">{error}<button onClick={() => setError('')}>×</button></div>}

      <nav className="tabs">
        {['dashboard', 'invoices', 'branches', 'tasks', 'accounting'].map((t) => (
          <button key={t} className={tab === t ? 'tab active' : 'tab'} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </nav>

      <main className="content">
        {tab === 'dashboard' && <Dashboard summary={summary} onRefresh={loadSummary} />}
        {tab === 'invoices' && <InvoicesPanel setError={setError} onRefresh={loadSummary} />}
        {tab === 'branches' && <BranchesPanel setError={setError} />}
        {tab === 'tasks' && <TasksPanel setError={setError} onRefresh={loadSummary} />}
        {tab === 'accounting' && <AccountingPanel setError={setError} />}
      </main>
    </div>
  );
}

function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState('admin@travel.com');
  const [password, setPassword] = useState('password');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/auth/login', { email, password });
      onLogin(data.user, data.token);
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={handleSubmit}>
        <h1>Travel Agency System</h1>
        <p className="subtitle">Office Management Login</p>
        {error && <div className="alert alert-error">{error}</div>}
        <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        <button className="btn btn-primary" type="submit" disabled={loading}>
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>
    </div>
  );
}

function Dashboard({ summary, onRefresh }) {
  return (
    <div>
      <div className="panel-header">
        <h2>Dashboard</h2>
        <button className="btn btn-secondary" onClick={onRefresh}>Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Unpaid Invoices</span>
          <span className="stat-value">{summary?.unpaid_invoices ?? '—'}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Tasks Due Today</span>
          <span className="stat-value">{summary?.tasks_due_today ?? '—'}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Total Revenue (Paid)</span>
          <span className="stat-value">${Number(summary?.total_revenue ?? 0).toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}

function InvoicesPanel({ setError, onRefresh }) {
  const [invoices, setInvoices] = useState([]);
  const [branches, setBranches] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    customer_name: '', customer_email: '', branch_id: '', tax_amount: '0',
    items: [{ description: '', quantity: '1', unit_price: '' }],
  });

  const load = useCallback(async () => {
    try {
      const [inv, br] = await Promise.all([api.get('/invoices'), api.get('/branches')]);
      setInvoices(inv.data);
      setBranches(br.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load invoices');
    }
  }, [setError]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/invoices', {
        ...form,
        branch_id: form.branch_id ? Number(form.branch_id) : null,
        tax_amount: Number(form.tax_amount) || 0,
        items: form.items.map((i) => ({
          description: i.description,
          quantity: Number(i.quantity),
          unit_price: Number(i.unit_price),
        })),
      });
      setShowForm(false);
      setForm({ customer_name: '', customer_email: '', branch_id: '', tax_amount: '0', items: [{ description: '', quantity: '1', unit_price: '' }] });
      load();
      onRefresh();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create invoice');
    }
  };

  const togglePaid = async (inv) => {
    try {
      await api.put(`/invoices/${inv.id}`, { payment_status: inv.payment_status === 'paid' ? 'unpaid' : 'paid' });
      load();
      onRefresh();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update invoice');
    }
  };

  return (
    <div>
      <div className="panel-header">
        <h2>Invoices</h2>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : 'New Invoice'}
        </button>
      </div>

      {showForm && (
        <form className="form-card" onSubmit={handleCreate}>
          <div className="form-row">
            <label>Customer Name<input value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} required /></label>
            <label>Customer Email<input type="email" value={form.customer_email} onChange={(e) => setForm({ ...form, customer_email: e.target.value })} /></label>
            <label>Branch
              <select value={form.branch_id} onChange={(e) => setForm({ ...form, branch_id: e.target.value })}>
                <option value="">— None —</option>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </label>
            <label>Tax Amount<input type="number" step="0.01" value={form.tax_amount} onChange={(e) => setForm({ ...form, tax_amount: e.target.value })} /></label>
          </div>
          <h3>Line Items</h3>
          {form.items.map((item, idx) => (
            <div key={idx} className="form-row">
              <label>Description<input value={item.description} onChange={(e) => { const items = [...form.items]; items[idx].description = e.target.value; setForm({ ...form, items }); }} required /></label>
              <label>Qty<input type="number" value={item.quantity} onChange={(e) => { const items = [...form.items]; items[idx].quantity = e.target.value; setForm({ ...form, items }); }} required /></label>
              <label>Unit Price<input type="number" step="0.01" value={item.unit_price} onChange={(e) => { const items = [...form.items]; items[idx].unit_price = e.target.value; setForm({ ...form, items }); }} required /></label>
            </div>
          ))}
          <button type="button" className="btn btn-secondary" onClick={() => setForm({ ...form, items: [...form.items, { description: '', quantity: '1', unit_price: '' }] })}>Add Item</button>
          <button className="btn btn-primary" type="submit">Create Invoice</button>
        </form>
      )}

      <table className="data-table">
        <thead>
          <tr><th>Number</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th><th>Actions</th></tr>
        </thead>
        <tbody>
          {invoices.map((inv) => (
            <tr key={inv.id}>
              <td>{inv.invoice_number}</td>
              <td>{inv.customer_name}</td>
              <td>{inv.invoice_date?.slice(0, 10)}</td>
              <td>${Number(inv.total_amount).toFixed(2)}</td>
              <td><span className={`badge badge-${inv.payment_status}`}>{inv.payment_status}</span></td>
              <td>
                <button className="btn btn-sm" onClick={() => togglePaid(inv)}>
                  Mark {inv.payment_status === 'paid' ? 'Unpaid' : 'Paid'}
                </button>
              </td>
            </tr>
          ))}
          {invoices.length === 0 && <tr><td colSpan="6" className="empty">No invoices yet</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function BranchesPanel({ setError }) {
  const [branches, setBranches] = useState([]);
  const [form, setForm] = useState({ name: '', code: '', address: '', email: '' });

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/branches');
      setBranches(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load branches');
    }
  }, [setError]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/branches', form);
      setForm({ name: '', code: '', address: '', email: '' });
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create branch');
    }
  };

  return (
    <div>
      <div className="panel-header"><h2>Branches</h2></div>
      <form className="form-card" onSubmit={handleCreate}>
        <div className="form-row">
          <label>Name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
          <label>Code<input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required maxLength={20} /></label>
          <label>Address<input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></label>
          <label>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
        </div>
        <button className="btn btn-primary" type="submit">Add Branch</button>
      </form>
      <table className="data-table">
        <thead><tr><th>Code</th><th>Name</th><th>Address</th><th>Email</th></tr></thead>
        <tbody>
          {branches.map((b) => (
            <tr key={b.id}><td>{b.code}</td><td>{b.name}</td><td>{b.address}</td><td>{b.email}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TasksPanel({ setError, onRefresh }) {
  const [tasks, setTasks] = useState([]);
  const [filterDue, setFilterDue] = useState('');
  const [form, setForm] = useState({ title: '', description: '', task_type: 'general', priority: 'medium', due_date: '' });

  const load = useCallback(async () => {
    try {
      const params = filterDue ? { due_date: filterDue } : {};
      const { data } = await api.get('/tasks', { params });
      setTasks(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load tasks');
    }
  }, [setError, filterDue]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/tasks', form);
      setForm({ title: '', description: '', task_type: 'general', priority: 'medium', due_date: '' });
      load();
      onRefresh();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create task');
    }
  };

  const markComplete = async (task) => {
    try {
      await api.put(`/tasks/${task.id}`, { status: task.status === 'completed' ? 'pending' : 'completed' });
      load();
      onRefresh();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update task');
    }
  };

  return (
    <div>
      <div className="panel-header">
        <h2>Tasks</h2>
        <label className="filter-label">Due date:
          <input type="date" value={filterDue} onChange={(e) => setFilterDue(e.target.value)} />
          {filterDue && <button className="btn btn-sm" onClick={() => setFilterDue('')}>Clear</button>}
        </label>
      </div>
      <form className="form-card" onSubmit={handleCreate}>
        <div className="form-row">
          <label>Title<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></label>
          <label>Type<input value={form.task_type} onChange={(e) => setForm({ ...form, task_type: e.target.value })} /></label>
          <label>Priority
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
            </select>
          </label>
          <label>Due Date<input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></label>
        </div>
        <label>Description<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} /></label>
        <button className="btn btn-primary" type="submit">Add Task</button>
      </form>
      <table className="data-table">
        <thead><tr><th>Title</th><th>Type</th><th>Priority</th><th>Due</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          {tasks.map((t) => (
            <tr key={t.id}>
              <td>{t.title}</td><td>{t.task_type}</td><td>{t.priority}</td>
              <td>{t.due_date?.slice(0, 10) || '—'}</td>
              <td><span className={`badge badge-${t.status}`}>{t.status}</span></td>
              <td>
                <button className="btn btn-sm" onClick={() => markComplete(t)}>
                  {t.status === 'completed' ? 'Reopen' : 'Complete'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AccountingPanel({ setError }) {
  const [accounts, setAccounts] = useState([]);
  const [entries, setEntries] = useState([]);
  const [typeFilter, setTypeFilter] = useState('');
  const [form, setForm] = useState({
    description: '',
    lines: [
      { account_id: '', debit: '', credit: '', description: '' },
      { account_id: '', debit: '', credit: '', description: '' },
    ],
  });

  const load = useCallback(async () => {
    try {
      const [acc, ent] = await Promise.all([
        api.get('/accounts', { params: typeFilter ? { type: typeFilter } : {} }),
        api.get('/journal-entries'),
      ]);
      setAccounts(acc.data);
      setEntries(ent.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load accounting data');
    }
  }, [setError, typeFilter]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/journal-entries', {
        description: form.description,
        lines: form.lines.map((l) => ({
          account_id: Number(l.account_id),
          debit: Number(l.debit) || 0,
          credit: Number(l.credit) || 0,
          description: l.description || null,
        })),
      });
      setForm({
        description: '',
        lines: [
          { account_id: '', debit: '', credit: '', description: '' },
          { account_id: '', debit: '', credit: '', description: '' },
        ],
      });
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create journal entry');
    }
  };

  const accountOptions = async () => {
    const { data } = await api.get('/accounts');
    return data;
  };

  const [allAcc, setAllAcc] = useState([]);
  useEffect(() => {
    accountOptions().then(setAllAcc).catch(() => {});
  }, []);

  return (
    <div>
      <div className="panel-header">
        <h2>Accounting</h2>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="">All account types</option>
          {['asset', 'liability', 'equity', 'revenue', 'expense'].map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      <h3>Chart of Accounts</h3>
      <table className="data-table">
        <thead><tr><th>Code</th><th>Name</th><th>Type</th></tr></thead>
        <tbody>
          {accounts.map((a) => (
            <tr key={a.id}><td>{a.code}</td><td>{a.name}</td><td>{a.type}</td></tr>
          ))}
        </tbody>
      </table>

      <h3>New Journal Entry</h3>
      <form className="form-card" onSubmit={handleCreate}>
        <label>Description<input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required /></label>
        {form.lines.map((line, idx) => (
          <div key={idx} className="form-row">
            <label>Account
              <select value={line.account_id} onChange={(e) => { const lines = [...form.lines]; lines[idx].account_id = e.target.value; setForm({ ...form, lines }); }} required>
                <option value="">Select account</option>
                {allAcc.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
              </select>
            </label>
            <label>Debit<input type="number" step="0.01" value={line.debit} onChange={(e) => { const lines = [...form.lines]; lines[idx].debit = e.target.value; setForm({ ...form, lines }); }} /></label>
            <label>Credit<input type="number" step="0.01" value={line.credit} onChange={(e) => { const lines = [...form.lines]; lines[idx].credit = e.target.value; setForm({ ...form, lines }); }} /></label>
          </div>
        ))}
        <button type="button" className="btn btn-secondary" onClick={() => setForm({ ...form, lines: [...form.lines, { account_id: '', debit: '', credit: '', description: '' }] })}>Add Line</button>
        <button className="btn btn-primary" type="submit">Post Entry</button>
      </form>

      <h3>Recent Journal Entries</h3>
      {entries.map((entry) => (
        <div key={entry.id} className="journal-entry">
          <strong>{entry.entry_date?.slice(0, 10)} — {entry.description}</strong>
          <table className="data-table compact">
            <thead><tr><th>Account</th><th>Debit</th><th>Credit</th></tr></thead>
            <tbody>
              {(entry.lines || []).map((l) => (
                <tr key={l.id}>
                  <td>{l.account_code} {l.account_name}</td>
                  <td>{Number(l.debit) > 0 ? `$${Number(l.debit).toFixed(2)}` : ''}</td>
                  <td>{Number(l.credit) > 0 ? `$${Number(l.credit).toFixed(2)}` : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}

export default App;
