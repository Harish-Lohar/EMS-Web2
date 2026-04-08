#!/usr/bin/env node
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const fs = require('fs');
const path = require('path');

// Read .env if present
const envPath = path.join(__dirname, '..', '.env');
const env = {};
if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, 'utf8');
  content.split(/\r?\n/).forEach((line) => {
    const m = line.match(/^\s*([^#=]+)=?(.*)$/);
    if (m) env[m[1].trim()] = m[2].trim();
  });
}

const MONGODB_URI = env.MONGODB_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017';
const MONGODB_DB_NAME = env.MONGODB_DB_NAME || process.env.MONGODB_DB_NAME || 'ems_db';
const mongo = MONGODB_URI.endsWith('/') ? MONGODB_URI + MONGODB_DB_NAME : `${MONGODB_URI}/${MONGODB_DB_NAME}`;

// Admin credentials (can be overridden via env ADMIN_EMAIL and ADMIN_PASSWORD)
const email = process.env.ADMIN_EMAIL || 'admin@ems.com';
const password = process.env.ADMIN_PASSWORD || 'admin@123';

(async () => {
  try {
    console.log('Connecting to', mongo);
    await mongoose.connect(mongo, { dbName: MONGODB_DB_NAME });
    console.log('Connected to MongoDB');

    // Loose schema to allow insertion into existing users collection
    const userSchema = new mongoose.Schema({}, { strict: false, collection: 'users' });
    const User = mongoose.model('AdminSeedUser', userSchema);

    const existing = await User.findOne({ email: email.toLowerCase() }).lean();

    const hashed = await bcrypt.hash(password, 12);

    if (existing) {
      console.log('Existing user found with email, updating to admin and resetting password');
      await User.updateOne({ _id: existing._id }, { $set: { role: 'admin', password: hashed, isActive: true, updatedAt: new Date() } });
      console.log('Updated existing user to admin:', email);
    } else {
      const now = new Date();
      await User.create({
        firstName: 'Admin',
        lastName: 'User',
        email: email.toLowerCase(),
        password: hashed,
        role: 'admin',
        isActive: true,
        createdAt: now,
        updatedAt: now,
      });
      console.log('Created admin user:', email);
    }

    await mongoose.disconnect();
    console.log('Disconnected. Admin user seeded successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Failed to create admin user:', err);
    process.exit(1);
  }
})();
