import { createContext, useContext, useEffect, useState } from 'react';
import axios from 'axios';

export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api' });
api.interceptors.request.use((c) => {
  const t = localStorage.getItem('token');
  if (t) c.headers.Authorization = 'Bearer ' + t;
  return c;
});
api.interceptors.response.use((r) => r, (e) => {
  if (e.response?.status === 401 && localStorage.getItem('token')) {
    localStorage.removeItem('token'); localStorage.removeItem('user');
    window.location.href = '/login';
  }
  return Promise.reject(e);
});

export const errMsg = (e) => e.response?.data?.message || 'Could not reach the server. Check your connection.';
export const money = (n) => 'Rs ' + Number(n).toLocaleString();
export const STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

export function useLoad(url) {
  const [d, setD] = useState();
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    api.get(url).then((r) => live && setD(r.data)).catch(() => live && setD(null));
    return () => { live = false; };
  }, [url, n]);
  return [d, () => setN((x) => x + 1)];
}
export const Wait = ({ d, children }) =>
  d === undefined ? <p>Loading…</p> : d === null ? <p className="err">Could not load this page. Refresh and try again.</p> : children;

const Ctx = createContext();
export const useApp = () => useContext(Ctx);
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

export function Provider({ children }) {
  const [user, setUser] = useState(read('user', null));
  const [cart, setCart] = useState(read('cart', []));
  useEffect(() => { localStorage.setItem('cart', JSON.stringify(cart)); }, [cart]);
  useEffect(() => { user ? localStorage.setItem('user', JSON.stringify(user)) : localStorage.removeItem('user'); }, [user]);

  const login = (data) => { localStorage.setItem('token', data.token); setUser(data.user); };
  const logout = () => { localStorage.removeItem('token'); setUser(null); setCart([]); };
  const add = (p) => setCart((c) => {
    const i = c.find((x) => x.id === p._id);
    if (!i) return [...c, { id: p._id, name: p.name, price: p.price, stock: p.quantity, qty: 1 }];
    return c.map((x) => (x.id === p._id ? { ...x, qty: Math.min(x.qty + 1, p.quantity) } : x));
  });
  const setQty = (id, q) => setCart((c) => c.map((x) => (x.id === id ? { ...x, qty: Math.max(1, Math.min(q, x.stock)) } : x)));
  const remove = (id) => setCart((c) => c.filter((x) => x.id !== id));
  const clear = () => setCart([]);
  return <Ctx.Provider value={{ user, setUser, login, logout, cart, add, setQty, remove, clear }}>{children}</Ctx.Provider>;
}
