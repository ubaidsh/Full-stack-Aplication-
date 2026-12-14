require('dns').setServers(['8.8.8.8', '1.1.1.1']);

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User } = require('./models');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD } = process.env;
  await User.findOneAndUpdate({ email },
    { name: 'Admin', email, password: await bcrypt.hash(ADMIN_PASSWORD, 10), role: 'admin', verified: true },
    { upsert: true });
  console.log('Admin ready');
  await mongoose.disconnect();
})();
