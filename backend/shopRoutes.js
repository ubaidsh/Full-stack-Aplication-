const router = require('express').Router();
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const { User, Category, Product, Order } = require('./models');
const { auth, admin, sendMail } = require('./utils');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024 } });
const notFound = (res) => res.status(404).json({ message: 'Not found' });

// Categories
router.get('/categories', async (req, res) => res.json(await Category.find()));
router.post('/categories', auth, admin, async (req, res) => res.status(201).json(await Category.create(req.body)));
router.put('/categories/:id', auth, admin, async (req, res) =>
  res.json(await Category.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })));
router.delete('/categories/:id', auth, admin, async (req, res) => {
  await Category.findByIdAndDelete(req.params.id);
  res.json({ message: 'Deleted' });
});

// Products
const toCloud = (file) => new Promise((ok, fail) =>
 cloudinary.uploader.upload_stream({ folder: 'products', timeout: 120000 },
    (err, r) => (err ? fail(err) : ok(r.secure_url))).end(file.buffer));

router.get('/products', async (req, res) => {
  const filter = {};
  if (req.query.q) filter.name = { $regex: String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  if (req.query.category) filter.category = String(req.query.category);
  res.json(await Product.find(filter).populate('category'));
});
router.get('/products/:id', async (req, res) => {
  const p = await Product.findById(req.params.id).populate('category');
  p ? res.json(p) : notFound(res);
});
const save = async (req, res) => {
  const data = { ...req.body };
  if (req.file) data.image = await toCloud(req.file);
  if (!req.params.id) return res.status(201).json(await Product.create(data));
  res.json(await Product.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true }));
};
router.post('/products', auth, admin, upload.single('image'), save);
router.put('/products/:id', auth, admin, upload.single('image'), save);
router.delete('/products/:id', auth, admin, async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.json({ message: 'Deleted' });
});

// Orders
const restock = (items) => Promise.all(items.map((i) =>
  Product.updateOne({ _id: i.product }, { $inc: { quantity: i.qty } })));

router.post('/orders', auth, async (req, res) => {
  const { items = [], address } = req.body;
  if (!items.length || !address) return res.status(400).json({ message: 'Items and address required' });
  const done = [];
  try {
    for (const { product, qty } of items) {
      if (!Number.isInteger(qty) || qty < 1) throw new Error('Invalid quantity');
      const p = await Product.findOneAndUpdate({ _id: product, quantity: { $gte: qty } }, { $inc: { quantity: -qty } });
      if (!p) throw new Error('Product out of stock');
      done.push({ product: p._id, name: p.name, price: p.price, qty });
    }
    const total = done.reduce((s, i) => s + i.price * i.qty, 0);
    const order = await Order.create({ user: req.user._id, items: done, total, address });
    await sendMail(req.user.email, 'Order confirmed', `Order ${order._id}, total ${total}`);
    res.status(201).json(order);
  } catch (e) {
    await restock(done);
    res.status(400).json({ message: e.message });
  }
});
router.get('/orders/mine', auth, async (req, res) =>
  res.json(await Order.find({ user: req.user._id }).sort('-createdAt')));
router.get('/orders', auth, admin, async (req, res) =>
  res.json(await Order.find().populate('user', 'name email phone').sort('-createdAt')));
router.get('/orders/:id', auth, async (req, res) => {
  const filter = { _id: req.params.id };
  if (req.user.role !== 'admin') filter.user = req.user._id;
  const o = await Order.findOne(filter).populate('user', 'name email phone');
  o ? res.json(o) : notFound(res);
});
router.put('/orders/:id/status', auth, admin, async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user');
  if (!order) return notFound(res);
  if (order.status === 'Cancelled') return res.status(400).json({ message: 'Order already cancelled' });
  order.status = req.body.status;
  await order.save();
  if (order.status === 'Cancelled') await restock(order.items);
  if (order.user) await sendMail(order.user.email, 'Order update', `Order ${order._id} is now ${order.status}`);
  res.json(order);
});

// Admin
router.get('/admin/stats', auth, admin, async (req, res) => {
  const [users, products, orders, byStatus] = await Promise.all([
    User.countDocuments({ role: 'user' }), Product.countDocuments(), Order.countDocuments(),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$total' } } }])
  ]);
  res.json({ users, products, orders, byStatus });
});
router.get('/admin/users', auth, admin, async (req, res) => res.json(await User.find({ role: 'user' })));
router.get('/admin/users/:id', auth, admin, async (req, res) => res.json(await User.findById(req.params.id)));
router.put('/admin/users/:id', auth, admin, async (req, res) =>
  res.json(await User.findOneAndUpdate({ _id: req.params.id, role: 'user' }, { active: !!req.body.active }, { new: true })));
router.delete('/admin/users/:id', auth, admin, async (req, res) => {
  await User.deleteOne({ _id: req.params.id, role: 'user' });
  res.json({ message: 'Deleted' });
});
module.exports = router;
