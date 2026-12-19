import { BrowserRouter, Routes, Route, Link, NavLink, Navigate, Outlet } from 'react-router-dom';
import { Provider, useApp } from './store';
import { Login, Register, Verify, Forgot, Reset } from './Auth';
import { Products, ProductDetail, Cart, Orders, OrderDetail, Profile } from './Shop';
import { Dashboard, AdminProducts, AdminCategories, AdminOrders, AdminUsers } from './Admin';

function Layout() {
  const { user, logout, cart } = useApp();
  const count = cart.reduce((s, i) => s + i.qty, 0);
  return <><header className="nav"><Link to="/" className="logo">Stockroom</Link><nav>
    <NavLink to="/" end>Shop</NavLink>
    {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
    {user ? <><NavLink to="/cart">Cart ({count})</NavLink><NavLink to="/orders">Orders</NavLink>
      <NavLink to="/profile">{user.name}</NavLink><button className="link" onClick={logout}>Sign out</button></>
      : <><NavLink to="/login">Sign in</NavLink><NavLink to="/register">Register</NavLink></>}
  </nav></header><main className="wrap"><Outlet /></main></>;
}
function Private({ role }) {
  const { user } = useApp();
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return <Outlet />;
}
const AdminLayout = () => <div className="admin"><aside>
  {[['/admin', 'Dashboard'], ['/admin/products', 'Products'], ['/admin/categories', 'Categories'], ['/admin/orders', 'Orders'], ['/admin/users', 'Users']]
    .map(([to, t]) => <NavLink key={to} to={to} end>{t}</NavLink>)}</aside><section><Outlet /></section></div>;

export default function App() {
  return <BrowserRouter><Provider><Routes><Route element={<Layout />}>
    <Route index element={<Products />} />
    <Route path="products/:id" element={<ProductDetail />} />
    <Route path="login" element={<Login />} />
    <Route path="register" element={<Register />} />
    <Route path="forgot" element={<Forgot />} />
    <Route path="reset/:token" element={<Reset />} />
    <Route path="verify/:token" element={<Verify />} />
    <Route element={<Private />}>
      <Route path="cart" element={<Cart />} />
      <Route path="orders" element={<Orders />} />
      <Route path="orders/:id" element={<OrderDetail />} />
      <Route path="profile" element={<Profile />} />
    </Route>
    <Route element={<Private role="admin" />}><Route path="admin" element={<AdminLayout />}>
      <Route index element={<Dashboard />} />
      <Route path="products" element={<AdminProducts />} />
      <Route path="categories" element={<AdminCategories />} />
      <Route path="orders" element={<AdminOrders />} />
      <Route path="users" element={<AdminUsers />} />
    </Route></Route>
    <Route path="*" element={<p>Page not found. <Link to="/">Go to shop</Link></p>} />
  </Route></Routes></Provider></BrowserRouter>;
}
