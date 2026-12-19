require('dns').setServers(['8.8.8.8', '1.1.1.1']);


require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

let db; // serverless mein connection reuse hota hai
app.use(async (req, res, next) => {
  db ||= mongoose.connect(process.env.MONGO_URI).catch((e) => { db = null; throw e; });
  await db;
  next();
});
app.use('/api/auth', require('./authRoutes'));
app.use('/api', require('./shopRoutes'));
app.use((err, req, res, next) => {
  console.error(err);
   res.status(500).json({ message: process.env.VERCEL ? 'Server error' : err.message });
});

if (require.main === module) app.listen(process.env.PORT || 5000, () => console.log('API running'));
module.exports = app;
