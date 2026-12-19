import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, errMsg, useLoad, Wait, money, useApp } from './store';

export const Stock = ({ n }) => n < 1 ? <span className="badge out">Out of stock</span>
  : n <= 5 ? <span className="badge low">Only {n} left</span> : <span className="badge">In stock</span>;
export const Img = ({ p, big }) => <div className={'img' + (big ? ' big' : '')}>{p.image && <img src={p.image} alt={p.name} />}</div>;

export function Products() {
  const { add } = useApp();
  const [q, setQ] = useState(''); const [cat, setCat] = useState('');
  const [list] = useLoad(`/products?q=${encodeURIComponent(q)}&category=${cat}`);
  const [cats] = useLoad('/categories');
  return <>
    <h1>Products</h1>
    <div className="bar">
      <input placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} />
      <select value={cat} onChange={(e) => setCat(e.target.value)}>
        <option value="">All categories</option>
        {(cats || []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
      </select>
    </div>
    <Wait d={list}>{list && (list.length ? <div className="grid">{list.map((p) =>
      <div className="card" key={p._id}>
        <Link to={'/products/' + p._id}><Img p={p} /><h3>{p.name}</h3></Link>
        <p className="mute">{p.category?.name || 'Uncategorised'}</p>
        <p><b>{money(p.price)}</b> <Stock n={p.quantity} /></p>
        <button className="btn" disabled={p.quantity < 1} onClick={() => add(p)}>Add to cart</button>
      </div>)}</div> : <p>No products match. Try a different search or category.</p>)}</Wait>
  </>;
}

export function ProductDetail() {
  const { id } = useParams(); const { add } = useApp(); const [p] = useLoad('/products/' + id); const [m, setM] = useState('');
  return <Wait d={p}>{p && <div className="detail"><Img p={p} big /><div>
    <h1>{p.name}</h1><p className="mute">{p.category?.name || 'Uncategorised'}</p>
    <p className="big">{money(p.price)}</p><Stock n={p.quantity} /><p>{p.description}</p>
    <button className="btn" disabled={p.quantity < 1} onClick={() => { add(p); setM('Added to cart.'); }}>Add to cart</button>
    {m && <p className="ok">{m} <Link to="/cart">View cart</Link></p>}
  </div></div>}</Wait>;
}

export function Cart() {
  const { cart, setQty, remove, clear } = useApp(); const nav = useNavigate();
  const [address, setAddress] = useState(''); const [err, setErr] = useState('');
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const place = async () => {
    try { const r = await api.post('/orders', { items: cart.map((i) => ({ product: i.id, qty: i.qty })), address }); clear(); nav('/orders/' + r.data._id); }
    catch (e) { setErr(errMsg(e)); }
  };
  if (!cart.length) return <><h1>Your cart</h1><p>Your cart is empty. <Link to="/">Browse products</Link></p></>;
  return <><h1>Your cart</h1>
    <div className="scroll"><table><thead><tr><th>Product</th><th>Price</th><th>Quantity</th><th>Subtotal</th><th /></tr></thead><tbody>
      {cart.map((i) => <tr key={i.id}><td>{i.name}</td><td>{money(i.price)}</td>
        <td className="qty"><button onClick={() => setQty(i.id, i.qty - 1)}>−</button> {i.qty} <button onClick={() => setQty(i.id, i.qty + 1)}>+</button></td>
        <td>{money(i.price * i.qty)}</td><td><button className="link" onClick={() => remove(i.id)}>Remove</button></td></tr>)}
    </tbody></table></div>
    <p className="big">Total {money(total)}</p>
    <textarea placeholder="Delivery address" value={address} onChange={(e) => setAddress(e.target.value)} />
    <button className="btn" disabled={!address.trim()} onClick={place}>Place order</button>
    {err && <p className="err">{err}</p>}</>;
}

export function Orders() {
  const [o] = useLoad('/orders/mine');
  return <><h1>My orders</h1><Wait d={o}>{o && (o.length ? <div className="scroll"><table>
    <thead><tr><th>Order</th><th>Date</th><th>Total</th><th>Status</th><th /></tr></thead><tbody>
      {o.map((x) => <tr key={x._id}><td>#{x._id.slice(-6)}</td><td>{new Date(x.createdAt).toLocaleDateString()}</td>
        <td>{money(x.total)}</td><td><span className={'badge s-' + x.status}>{x.status}</span></td>
        <td><Link to={'/orders/' + x._id}>Details</Link></td></tr>)}</tbody></table></div>
    : <p>No orders yet. <Link to="/">Start shopping</Link></p>)}</Wait></>;
}

export function OrderDetail() {
  const { id } = useParams(); const { user } = useApp(); const [o] = useLoad('/orders/' + id);
  return <Wait d={o}>{o && <><h1>Order #{o._id.slice(-6)}</h1>
    <p><span className={'badge s-' + o.status}>{o.status}</span> placed {new Date(o.createdAt).toLocaleString()}</p>
    {user.role === 'admin' && o.user && <p>Customer: {o.user.name}, {o.user.email}{o.user.phone ? ', ' + o.user.phone : ''}</p>}
    <p>Deliver to: {o.address}</p>
    <div className="scroll"><table><thead><tr><th>Product</th><th>Price</th><th>Qty</th><th>Subtotal</th></tr></thead><tbody>
      {o.items.map((i, k) => <tr key={k}><td>{i.name}</td><td>{money(i.price)}</td><td>{i.qty}</td><td>{money(i.price * i.qty)}</td></tr>)}
    </tbody></table></div><p className="big">Total {money(o.total)}</p></>}</Wait>;
}

export function Profile() {
  const { setUser } = useApp(); const [me] = useLoad('/auth/me'); const [m, setM] = useState(''); const [pm, setPm] = useState('');
  const save = async (e) => {
    e.preventDefault();
    try { const r = await api.put('/auth/me', Object.fromEntries(new FormData(e.target))); setUser((u) => ({ ...u, name: r.data.name })); setM('Profile saved.'); }
    catch (x) { setM(errMsg(x)); }
  };
  const pw = async (e) => {
    e.preventDefault(); const form = e.target;
    try { await api.put('/auth/password', Object.fromEntries(new FormData(form))); form.reset(); setPm('Password changed.'); }
    catch (x) { setPm(errMsg(x)); }
  };
  return <Wait d={me}>{me && <div className="auth"><h1>Profile</h1>
    <form onSubmit={save}><p className="mute">{me.email}</p>
      <input name="name" defaultValue={me.name} placeholder="Name" required />
      <input name="phone" defaultValue={me.phone || ''} placeholder="Phone" />
      <button className="btn">Save profile</button>{m && <p className="ok">{m}</p>}</form>
    <h2>Change password</h2>
    <form onSubmit={pw}><input name="oldPassword" type="password" placeholder="Current password" required />
      <input name="newPassword" type="password" minLength={6} placeholder="New password" required />
      <button className="btn">Change password</button>{pm && <p className="ok">{pm}</p>}</form></div>}</Wait>;
}
