const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });
dotenv.config();

const bcrypt = require('bcryptjs');
const { pool, query } = require('../config/db');

async function run() {
  const email = (process.env.ADMIN_EMAIL || process.env.SUPER_ADMIN_EMAIL || 'admin@s3technologies.in').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || process.env.SUPER_ADMIN_PASSWORD || 'Admin@123';
  const name = process.env.ADMIN_NAME || process.env.SUPER_ADMIN_NAME || 'Super Admin';

  const existing = await query('SELECT id, email, role_id FROM admins WHERE email = ? LIMIT 1', [email]);
  const hash = await bcrypt.hash(password, 10);
  const roles = await query("SELECT id FROM roles WHERE name = 'Super Admin' LIMIT 1");
  const superRoleId = roles[0]?.id || null;

  if (existing.length > 0) {
    await query(
      'UPDATE admins SET password_hash = ?, name = ?, status = ?, role_id = COALESCE(role_id, ?) WHERE id = ?',
      [hash, name, 'active', superRoleId, existing[0].id]
    );
    console.log(`Updated admin password/login for: ${email}`);
  } else {
    const admins = await query('SELECT id, email FROM admins ORDER BY id ASC');
    if (admins.length === 0) {
      await query(
        'INSERT INTO admins (name, email, password_hash, role_id, status) VALUES (?, ?, ?, ?, ?)',
        [name, email, hash, superRoleId, 'active']
      );
      console.log(`Created admin: ${email}`);
    } else if (admins.length === 1) {
      await query(
        'UPDATE admins SET email = ?, password_hash = ?, name = ?, status = ?, role_id = COALESCE(role_id, ?) WHERE id = ?',
        [email, hash, name, 'active', superRoleId, admins[0].id]
      );
      console.log(`Updated existing single admin (${admins[0].email}) to: ${email}`);
    } else {
      console.log('Multiple admins exist and none match the requested email. No changes made.');
      console.log('Existing admins:', admins.map((a) => a.email).join(', '));
      console.log('Set ADMIN_EMAIL/ADMIN_PASSWORD env vars to target a specific admin, then rerun.');
      process.exitCode = 1;
    }
  }

  await pool.end();
}

run().catch(async (err) => {
  console.error('Set-admin failed:', err.message);
  try { await pool.end(); } catch {}
  process.exit(1);
});
