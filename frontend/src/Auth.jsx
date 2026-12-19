import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, errMsg, useApp } from './store';

const useForm = (fn) => {
  const [msg, setMsg] = useState(''); const [ok, setOk] = useState(false); const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setMsg('');
    try { const m = await fn(Object.fromEntries(new FormData(e.target))); setOk(true); setMsg(m || ''); }
    catch (x) { setOk(false); setMsg(errMsg(x)); }
    setBusy(false);
  };
  return { submit, msg, ok, busy };
};
const Msg = ({ f }) => f.msg && <p className={f.ok ? 'ok' : 'err'}>{f.msg}</p>;
const Shell = ({ title, children }) => <div className="auth"><h1>{title}</h1>{children}</div>;

export function Login() {
  const { login } = useApp(); const nav = useNavigate();
  const f = useForm(async (v) => {
    const r = await api.post('/auth/login', v);
    login(r.data); nav(r.data.user.role === 'admin' ? '/admin' : '/');
  });
  return <Shell title="Sign in"><form onSubmit={f.submit}>
    <input name="email" type="email" placeholder="Email" required />
    <input name="password" type="password" placeholder="Password" required />
    <button className="btn" disabled={f.busy}>Sign in</button><Msg f={f} /></form>
    <p><Link to="/forgot">Forgot password?</Link></p><p>New here? <Link to="/register">Create an account</Link></p></Shell>;
}

export function Register() {
  const f = useForm(async (v) => (await api.post('/auth/register', v)).data.message);
  return <Shell title="Create account"><form onSubmit={f.submit}>
    <input name="name" placeholder="Full name" required />
    <input name="email" type="email" placeholder="Email" required />
    <input name="password" type="password" minLength={6} placeholder="Password (6+ characters)" required />
    <button className="btn" disabled={f.busy}>Create account</button><Msg f={f} /></form>
    <p>Already registered? <Link to="/login">Sign in</Link></p></Shell>;
}

export function Verify() {
  const { token } = useParams(); const [s, setS] = useState('Verifying your email…'); const [ok, setOk] = useState(null);
  useEffect(() => {
    api.get('/auth/verify/' + token).then(() => { setOk(true); setS('Email verified.'); })
      .catch((e) => { setOk(false); setS(errMsg(e)); });
  }, [token]);
  return <Shell title="Email verification"><p className={ok === null ? '' : ok ? 'ok' : 'err'}>{s}</p>
    {ok && <Link className="btn" to="/login">Sign in</Link>}</Shell>;
}

export function Forgot() {
  const f = useForm(async (v) => (await api.post('/auth/forgot', v)).data.message);
  return <Shell title="Reset password"><form onSubmit={f.submit}>
    <input name="email" type="email" placeholder="Email" required />
    <button className="btn" disabled={f.busy}>Send reset link</button><Msg f={f} /></form></Shell>;
}

export function Reset() {
  const { token } = useParams();
  const f = useForm(async (v) => (await api.post('/auth/reset/' + token, v)).data.message + '. You can sign in now.');
  return <Shell title="Choose a new password"><form onSubmit={f.submit}>
    <input name="password" type="password" minLength={6} placeholder="New password" required />
    <button className="btn" disabled={f.busy}>Save password</button><Msg f={f} /></form>
    {f.ok && <Link to="/login">Go to sign in</Link>}</Shell>;
}
