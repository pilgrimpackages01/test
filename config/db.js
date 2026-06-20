const path = require('path');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');

const dbDir = path.join(__dirname, '..', 'database');
const dbPath = path.join(dbDir, 'recruitment.db');

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new sqlite3.Database(dbPath);

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows || []);
    });
  });
}

async function init() {
  await run(`
    CREATE TABLE IF NOT EXISTS applicants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      application_id TEXT UNIQUE,
      full_name TEXT,
      email TEXT,
      mobile TEXT,
      address TEXT,
      applied_position TEXT,
      resume_path TEXT,
      cover_letter_path TEXT,
      document_path TEXT,
      custom_fields TEXT,
      created_at TEXT
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE,
      password_hash TEXT,
      created_at TEXT
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS form_fields (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      label TEXT NOT NULL,
      name TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL,
      required INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1,
      options TEXT,
      sort_order INTEGER DEFAULT 0,
      created_at TEXT
    )
  `);

  const formFieldColumns = await all('PRAGMA table_info(form_fields)');
  if (!formFieldColumns.some(col => col.name === 'options')) {
    await run('ALTER TABLE form_fields ADD COLUMN options TEXT');
  }
  if (!formFieldColumns.some(col => col.name === 'sort_order')) {
    await run('ALTER TABLE form_fields ADD COLUMN sort_order INTEGER DEFAULT 0');
  }

  const adminUsername = process.env.ADMIN_USERNAME || 'admin';
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

  const existingAdmin = await get('SELECT * FROM admin_users WHERE username = ?', [adminUsername]);
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    await run('INSERT INTO admin_users (username, password_hash, created_at) VALUES (?, ?, ?)', [
      adminUsername,
      passwordHash,
      new Date().toISOString()
    ]);
  }

  const settingsRows = [
    ['company_name', process.env.COMPANY_NAME || 'Internal Recruitment Portal'],
    ['form_title', process.env.FORM_TITLE || 'Job Application Form'],
    ['success_message', process.env.SUCCESS_MESSAGE || 'Your application has been submitted successfully.']
  ];

  for (const [key, value] of settingsRows) {
    const existing = await get('SELECT value FROM settings WHERE key = ?', [key]);
    if (!existing) {
      await run('INSERT INTO settings (key, value) VALUES (?, ?)', [key, value]);
    }
  }

  const defaultFieldCount = await get('SELECT COUNT(*) AS count FROM form_fields');
  if (!defaultFieldCount || defaultFieldCount.count === 0) {
    await run('INSERT INTO form_fields (label, name, type, required, active, options, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
      'Full Name',
      'full_name',
      'text',
      1,
      1,
      null,
      1,
      new Date().toISOString()
    ]);
    await run('INSERT INTO form_fields (label, name, type, required, active, options, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
      'Email',
      'email',
      'email',
      1,
      1,
      null,
      2,
      new Date().toISOString()
    ]);
    await run('INSERT INTO form_fields (label, name, type, required, active, options, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
      'Phone',
      'phone',
      'tel',
      0,
      1,
      null,
      3,
      new Date().toISOString()
    ]);
    await run('INSERT INTO form_fields (label, name, type, required, active, options, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
      'Applied Position',
      'applied_position',
      'select',
      1,
      1,
      'Software Engineer\nProduct Manager\nDesigner\nOperations',
      4,
      new Date().toISOString()
    ]);
    await run('INSERT INTO form_fields (label, name, type, required, active, options, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
      'Resume',
      'resume',
      'file',
      1,
      1,
      null,
      5,
      new Date().toISOString()
    ]);
  }
}

module.exports = {
  db,
  init,
  run,
  get,
  all
};
