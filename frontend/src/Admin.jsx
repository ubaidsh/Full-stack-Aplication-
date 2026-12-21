import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errMsg, useLoad, Wait, money, STATUSES } from './store';
import { Img } from './Shop';

export function Dashboard() {
  const [s] = useLoad('/admin/stats');
  const get = (n) => s.byStatus.find((x) => x._id === n)?.count || 0;
  const sales = s?.byStatus.filter((x) => x._id !== 'Cancelled').reduce((a, x) => a + x.amount, 0);
  return <Wait d={s}>{s && <><h1>Dashboard</h1><div className="grid stats">
    {[['Users', s.users], ['Products', s.products], ['Orders', s.orders], ['Pending', get('Pending')],
      ['Completed', get('Delivered')], ['Cancelled', get('Cancelled')], ['Sales (excl. cancelled)', money(sales)]]
      .map(([k, v]) => <div className="card" key={k}><p className="mute">{k}</p><b className="big">{v}</b></div>)}
  </div><h2>Orders by status</h2><table><thead><tr><th>Status</th><th>Orders</th><th>Amount</th></tr></thead><tbody>
    {s.byStatus.map((x) => <tr key={x._id}><td>{x._id}</td><td>{x.count}</td><td>{money(x.amount)}</td></tr>)}</tbody></table></>}</Wait>;
}

export function AdminProducts() {
  const [q, setQ] = useState(''); const [cat, setCat] = useState('');
  const [list, reload] = useLoad(`/products?q=${encodeURIComponent(q)}&category=${cat}`);
  const [cats] = useLoad('/categories');
  const [edit, setEdit] = useState(null); const [msg, setMsg] = useState('');
  const save = async (e) => {
    e.preventDefault(); const f = new FormData(e.target);
    const url = f.get('imageUrl'); f.delete('imageUrl');
    for (const [k, v] of [...f.entries()]) if (v === '' || (v instanceof File && !v.size)) f.delete(k);
    if (!f.has('image') && url) f.append('image', url);
    try { edit._id ? await api.put('/products/' + edit._id, f) : await api.post('/products', f); setEdit(null); setMsg(''); reload(); }
    catch (x) { setMsg(errMsg(x)); }
  };
  const del = async (p) => { if (window.confirm(`Delete ${p.name}?`)) { await api.delete('/products/' + p._id); reload(); } };
  return <><h1>Products</h1>
    <div className="bar"><input placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} />
      <select value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>
        {(cats || []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select>
      <button className="btn" onClick={() => setEdit({})}>Add product</button></div>
    {edit && <form className="panel" key={edit._id || 'new'} onSubmit={save}>
      <h2>{edit._id ? 'Edit product' : 'New product'}</h2>
      <input name="name" defaultValue={edit.name} placeholder="Name" required />
      <textarea name="description" defaultValue={edit.description} placeholder="Description" />
      <input name="price" type="number" min="0" step="any" defaultValue={edit.price} placeholder="Price" required />
      <input name="quantity" type="number" min="0" step="1" defaultValue={edit.quantity} placeholder="Quantity in stock" required />
      <select name="category" defaultValue={edit.category?._id || ''}><option value="">No category</option>
        {(cats || []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select>
      <input name="image" type="file" accept="image/*" />
      <input name="imageUrl" type="url" placeholder="Or paste an image link (https://...jpg)" />
      <div><button className="btn">Save product</button> <button type="button" className="link" onClick={() => setEdit(null)}>Cancel</button></div>
      {msg && <p className="err">{msg}</p>}</form>}
    <Wait d={list}>{list && <div className="scroll"><table><thead><tr><th /><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th /></tr></thead><tbody>
      {list.map((p) => <tr key={p._id}><td className="thumb"><Img p={p} /></td><td>{p.name}</td><td>{p.category?.name || '-'}</td>
        <td>{money(p.price)}</td><td>{p.quantity}</td>
        <td><button className="link" onClick={() => setEdit(p)}>Edit</button> <button className="link danger" onClick={() => del(p)}>Delete</button></td></tr>)}
    </tbody></table></div>}</Wait></>;
}

export function AdminCategories() {
  const [list, reload] = useLoad('/categories'); const [edit, setEdit] = useState({}); const [msg, setMsg] = useState('');
  const save = async (e) => {
    e.preventDefault(); const v = Object.fromEntries(new FormData(e.target));
    try { edit._id ? await api.put('/categories/' + edit._id, v) : await api.post('/categories', v); setEdit({}); setMsg(''); reload(); }
    catch (x) { setMsg(errMsg(x)); }
  };
  const del = async (c) => { if (window.confirm(`Delete ${c.name}?`)) { await api.delete('/categories/' + c._id); reload(); } };
  return <><h1>Categories</h1>
    <form className="panel" key={edit._id || 'new'} onSubmit={save}>
      <input name="name" defaultValue={edit.name} placeholder="Category name" required />
      <input name="description" defaultValue={edit.description} placeholder="Description" />
      <div><button className="btn">{edit._id ? 'Save category' : 'Add category'}</button>
        {edit._id && <button type="button" className="link" onClick={() => setEdit({})}>Cancel</button>}</div>
      {msg && <p className="err">{msg}</p>}</form>
    <Wait d={list}>{list && <table><thead><tr><th>Name</th><th>Description</th><th /></tr></thead><tbody>
      {list.map((c) => <tr key={c._id}><td>{c.name}</td><td>{c.description}</td>
        <td><button className="link" onClick={() => setEdit(c)}>Edit</button> <button className="link danger" onClick={() => del(c)}>Delete</button></td></tr>)}
    </tbody></table>}</Wait></>;
}

export function AdminOrders() {
  const [list, reload] = useLoad('/orders'); const [err, setErr] = useState('');
  const setStatus = async (id, status) => { try { await api.put(`/orders/${id}/status`, { status }); setErr(''); } catch (x) { setErr(errMsg(x)); } reload(); };
  return <><h1>Orders</h1>{err && <p className="err">{err}</p>}
    <Wait d={list}>{list && (list.length ? <div className="scroll"><table><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th><th /></tr></thead><tbody>
      {list.map((o) => <tr key={o._id}><td>#{o._id.slice(-6)}</td><td>{o.user ? `${o.user.name} (${o.user.email})` : 'Deleted user'}</td>
        <td>{new Date(o.createdAt).toLocaleDateString()}</td><td>{money(o.total)}</td>
        <td><select value={o.status} disabled={o.status === 'Cancelled'} onChange={(e) => setStatus(o._id, e.target.value)}>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}</select></td>
        <td><Link to={'/orders/' + o._id}>Details</Link></td></tr>)}</tbody></table></div> : <p>No orders yet.</p>)}</Wait></>;
}

export function AdminUsers() {
  const [list, reload] = useLoad('/admin/users');
  const toggle = async (u) => { await api.put('/admin/users/' + u._id, { active: !u.active }); reload(); };
  const del = async (u) => { if (window.confirm(`Delete ${u.name}?`)) { await api.delete('/admin/users/' + u._id); reload(); } };
  return <><h1>Users</h1><Wait d={list}>{list && (list.length ? <div className="scroll"><table>
    <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Verified</th><th>Joined</th><th>Status</th><th /></tr></thead><tbody>
      {list.map((u) => <tr key={u._id}><td>{u.name}</td><td>{u.email}</td><td>{u.phone || '-'}</td><td>{u.verified ? 'Yes' : 'No'}</td>
        <td>{new Date(u.createdAt).toLocaleDateString()}</td><td>{u.active ? 'Active' : 'Deactivated'}</td>
        <td><button className="link" onClick={() => toggle(u)}>{u.active ? 'Deactivate' : 'Activate'}</button> <button className="link danger" onClick={() => del(u)}>Delete</button></td></tr>)}
    </tbody></table></div> : <p>No registered users yet.</p>)}</Wait></>;
}