const { Schema, model } = require('mongoose');
const opts = { timestamps: true };
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name });

exports.User = model('User', new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true, select: false },
  phone: String,
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  verified: { type: Boolean, default: false },
  active: { type: Boolean, default: true },
  verifyToken: { type: String, select: false },
  resetToken: { type: String, select: false },
  resetExpires: { type: Date, select: false }
}, opts));

exports.Category = model('Category', new Schema({
  name: { type: String, required: true, unique: true }, description: String
}, opts));

exports.Product = model('Product', new Schema({
  name: { type: String, required: true }, description: String,
  price: { type: Number, required: true, min: 0 },
  quantity: { type: Number, required: true, min: 0 },
  category: ref('Category'), image: String
}, opts));

exports.Order = model('Order', new Schema({
  user: ref('User'),
  items: [{ product: ref('Product'), name: String, price: Number, qty: Number }],
  total: Number, address: { type: String, required: true },
  status: { type: String, default: 'Pending',
    enum: ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'] }
}, opts));
