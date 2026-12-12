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

(async () => {
  try {
    console.log('Connecting to', mongo);
    await mongoose.connect(mongo, { dbName: MONGODB_DB_NAME });
    console.log('Connected to MongoDB');

    const userSchema = new mongoose.Schema({}, { strict: false, collection: 'users' });
    const User = mongoose.model('ResetPasswordUser', userSchema);

    const users = await User.find({}).lean();
    console.log(`Found ${users.length} users`);

    let updated = 0;
    for (const user of users) {
      const password = user.email;
      const hashed = await bcrypt.hash(password, 12);

      await User.updateOne(
        { _id: user._id },
        { $set: { password: hashed, refreshToken: null } }
      );

      console.log(`  ✓ ${user.email} → password set to "${password}"`);
      updated++;
    }

    console.log(`\nDone. Updated ${updated}/${users.length} users.`);
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Failed:', err);
    process.exit(1);
  }
})();
