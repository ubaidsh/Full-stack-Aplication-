const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('./models');
const { sendMail, hash, newToken, auth } = require('./utils');
const bad = (res, message) => res.status(400).json({ message });

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || String(password || '').length < 6) return bad(res, 'Name, email, 6+ char password required');
  if (await User.findOne({ email: String(email).toLowerCase() })) return bad(res, 'Email already registered');
  const token = newToken();
  await User.create({ name, email, password: await bcrypt.hash(String(password), 10), verifyToken: hash(token) });
  await sendMail(email, 'Verify your account', `${process.env.CLIENT_URL}/verify/${token}`);
  res.status(201).json({ message: 'Check your email to verify' });
});

router.get('/verify/:token', async (req, res) => {
  const user = await User.findOneAndUpdate({ verifyToken: hash(req.params.token) },
    { verified: true, $unset: { verifyToken: 1 } });
  if (!user) return bad(res, 'Invalid link');
  await sendMail(user.email, 'Account verified', 'Your account is now verified.');
  res.json({ message: 'Verified' });
});

router.post('/login', async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email).toLowerCase() }).select('+password');
  if (!user || !(await bcrypt.compare(String(req.body.password), user.password))) return bad(res, 'Wrong email or password');
  if (!user.verified || !user.active) return bad(res, 'Account not verified or deactivated');
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user._id, name: user.name, role: user.role } });
});

router.post('/forgot', async (req, res) => {
  const token = newToken();
  const user = await User.findOneAndUpdate({ email: String(req.body.email).toLowerCase() },
    { resetToken: hash(token), resetExpires: Date.now() + 3600000 });
  if (user) await sendMail(user.email, 'Reset password', `${process.env.CLIENT_URL}/reset/${token}`);
  res.json({ message: 'If the email exists, a link was sent' });
});

router.post('/reset/:token', async (req, res) => {
  const password = String(req.body.password || '');
  if (password.length < 6) return bad(res, 'Password too short');
  const user = await User.findOneAndUpdate(
    { resetToken: hash(req.params.token), resetExpires: { $gt: new Date() } },
    { password: await bcrypt.hash(password, 10), $unset: { resetToken: 1, resetExpires: 1 } });
  if (!user) return bad(res, 'Link expired or invalid');
  await sendMail(user.email, 'Password changed', 'Your password was changed.');
  res.json({ message: 'Password updated' });
});

router.get('/me', auth, (req, res) => res.json(req.user));
router.put('/me', auth, async (req, res) => {
  const { name, phone } = req.body;
  Object.assign(req.user, { name: name || req.user.name, phone });
  res.json(await req.user.save());
});
router.put('/password', auth, async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  const next = String(req.body.newPassword || '');
  if (next.length < 6 || !(await bcrypt.compare(String(req.body.oldPassword), user.password))) return bad(res, 'Check your passwords');
  user.password = await bcrypt.hash(next, 10);
  await user.save();
  res.json({ message: 'Password changed' });
});
module.exports = router;
