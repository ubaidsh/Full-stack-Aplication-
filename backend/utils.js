const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const { User } = require('./models');

const transport = nodemailer.createTransport({
  service: 'gmail', auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
});
// Email fail ho to request crash na ho
exports.sendMail = async (to, subject, text) => {
  try { await transport.sendMail({ from: process.env.SMTP_USER, to, subject, text }); }
  catch (e) { console.error('Mail error:', e.message); }
};
exports.hash = (t) => crypto.createHash('sha256').update(t).digest('hex');
exports.newToken = () => crypto.randomBytes(32).toString('hex');

exports.auth = async (req, res, next) => {
  try {
    const { id } = jwt.verify((req.headers.authorization || '').split(' ')[1], process.env.JWT_SECRET);
    req.user = await User.findById(id);
  } catch { req.user = null; }
  if (!req.user || !req.user.active) return res.status(401).json({ message: 'Please login' });
  next();
};
exports.admin = (req, res, next) =>
  req.user.role === 'admin' ? next() : res.status(403).json({ message: 'Admin only' });
