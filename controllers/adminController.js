const bcrypt = require('bcrypt');
const { get, all, run } = require('../config/db');
const ExcelJS = require('exceljs');
const qrcode = require('qrcode');
const fs = require('fs');
const path = require('path');

function formatDate(dateString) {
  if (!dateString) return '';
  return new Date(dateString).toLocaleDateString();
}

function parseJson(data) {
  try {
    return JSON.parse(data || '[]');
  } catch (error) {
    return [];
  }
}

function toDisplayValue(value) {
  if (value === null || value === undefined || value === '') return '';
  if (Array.isArray(value)) return value.join(', ');
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

async function loginPage(req, res) {
  res.render('pages/login');
}

async function login(req, res) {
  const { username, password } = req.body;
  const admin = await get('SELECT * FROM admin_users WHERE username = ?', [username]);

  if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
    return res.status(401).render('pages/login', { error: 'Invalid credentials' });
  }

  req.session.user = { id: admin.id, username: admin.username };
  res.redirect('/admin');
}

async function logout(req, res) {
  req.session.destroy(() => res.redirect('/admin/login'));
}

async function dashboard(req, res) {
  const search = (req.query.search || '').trim();
  const selectedPosition = (req.query.position || '').trim();
  const range = req.query.range || '';

  let query = 'SELECT * FROM applicants';
  const params = [];
  const conditions = [];

  if (search) {
    conditions.push('(full_name LIKE ? OR email LIKE ? OR mobile LIKE ? OR application_id LIKE ? OR applied_position LIKE ?)');
    const term = `%${search}%`;
    params.push(term, term, term, term, term);
  }

  if (selectedPosition) {
    conditions.push('applied_position = ?');
    params.push(selectedPosition);
  }

  if (range === 'today') {
    conditions.push('date(created_at) = date("now")');
  } else if (range === 'week') {
    conditions.push('created_at >= datetime("now", "-7 day")');
  } else if (range === 'month') {
    conditions.push('created_at >= datetime("now", "-1 month")');
  }

  if (conditions.length) {
    query += ' WHERE ' + conditions.join(' AND ');
  }
  query += ' ORDER BY created_at DESC';

  const applicants = await all(query, params);
  const formFields = await all('SELECT * FROM form_fields WHERE active = 1 ORDER BY sort_order ASC, id ASC');
  const allPositions = await all('SELECT DISTINCT applied_position FROM applicants WHERE applied_position IS NOT NULL AND applied_position != "" ORDER BY applied_position');
  const total = applicants.length;
  const today = applicants.filter(a => new Date(a.created_at).toDateString() === new Date().toDateString()).length;
  const week = applicants.filter(a => {
    const now = new Date();
    const date = new Date(a.created_at);
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(now.getDate() - 7);
    return date >= oneWeekAgo;
  }).length;
  const month = applicants.filter(a => {
    const now = new Date();
    const date = new Date(a.created_at);
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  }).length;

  const applicantsWithData = applicants.map(applicant => {
    const customValues = parseJson(applicant.custom_fields);
    const valuesByName = {};
    for (const item of customValues) {
      if (item && item.name) {
        valuesByName[item.name] = item.value;
      }
    }

    return {
      ...applicant,
      dynamicValues: valuesByName
    };
  });

  const companyName = await getSetting('company_name');
  res.render('pages/dashboard', {
    companyName,
    applicants: applicantsWithData,
    formFields,
    fields: formFields,
    allPositions,
    total,
    today,
    week,
    month,
    formatDate,
    search,
    selectedPosition,
    range,
    toDisplayValue
  });
}

async function applicantDetails(req, res) {
  const applicant = await get('SELECT * FROM applicants WHERE id = ?', [req.params.id]);
  if (!applicant) return res.status(404).send('Applicant not found');
  const customFields = applicant.custom_fields ? JSON.parse(applicant.custom_fields) : [];
  const companyName = await getSetting('company_name');
  res.render('pages/applicant-details', { applicant, customFields, formatDate, companyName });
}

async function deleteApplication(req, res) {
  const applicant = await get('SELECT * FROM applicants WHERE id = ?', [req.params.id]);
  if (applicant) {
    if (applicant.resume_path && fs.existsSync(applicant.resume_path)) fs.unlinkSync(applicant.resume_path);
    if (applicant.cover_letter_path && fs.existsSync(applicant.cover_letter_path)) fs.unlinkSync(applicant.cover_letter_path);
    if (applicant.document_path && fs.existsSync(applicant.document_path)) fs.unlinkSync(applicant.document_path);
    await run('DELETE FROM applicants WHERE id = ?', [req.params.id]);
  }
  res.redirect('/admin');
}

async function downloadFile(req, res) {
  const applicant = await get('SELECT * FROM applicants WHERE id = ?', [req.params.id]);
  const field = req.params.field;
  let filePath = null;

  if (field === 'resume') filePath = applicant.resume_path;
  if (field === 'cover_letter') filePath = applicant.cover_letter_path;
  if (field === 'documents') filePath = applicant.document_path;

  if (!filePath || !fs.existsSync(filePath)) return res.status(404).send('File not found');
  const ext = path.extname(filePath).toLowerCase();
  const isPdf = ext === '.pdf';

  res.setHeader('Content-Disposition', `attachment; filename="${path.basename(filePath)}"`);
  if (isPdf) {
    res.setHeader('Content-Type', 'application/pdf');
  } else {
    res.setHeader('Content-Type', 'application/octet-stream');
  }
  res.sendFile(filePath);
}

async function previewFile(req, res) {
  const applicant = await get('SELECT * FROM applicants WHERE id = ?', [req.params.id]);
  const field = req.params.field;
  let filePath = null;

  if (field === 'resume') filePath = applicant.resume_path;
  if (field === 'cover_letter') filePath = applicant.cover_letter_path;
  if (field === 'documents') filePath = applicant.document_path;

  if (!filePath || !fs.existsSync(filePath)) return res.status(404).send('File not found');
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.pdf') {
    res.setHeader('Content-Type', 'application/pdf');
    res.sendFile(filePath);
  } else {
    res.redirect(`/admin/download/${req.params.id}/${field}`);
  }
}

async function formFieldsPage(req, res) {
  const fields = await all('SELECT * FROM form_fields ORDER BY sort_order ASC, id ASC');
  const companyName = await getSetting('company_name');
  res.render('pages/form-fields', { fields, companyName });
}

async function addFormField(req, res) {
  const { label, name, type, options } = req.body;
  if (!label || !name || !type) {
    return res.redirect('/admin/form-fields');
  }
  const countRow = await get('SELECT COUNT(*) AS count FROM form_fields');
  const sortOrder = countRow && countRow.count !== undefined ? countRow.count + 1 : 1;
  await run('INSERT INTO form_fields (label, name, type, required, active, options, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
    label,
    name,
    type,
    0,
    1,
    options || null,
    sortOrder,
    new Date().toISOString()
  ]);
  res.redirect('/admin/form-fields');
}

async function toggleFieldActive(req, res) {
  const field = await get('SELECT * FROM form_fields WHERE id = ?', [req.params.id]);
  if (!field) return res.redirect('/admin/form-fields');
  await run('UPDATE form_fields SET active = ? WHERE id = ?', [field.active ? 0 : 1, req.params.id]);
  res.redirect('/admin/form-fields');
}

async function toggleFieldRequired(req, res) {
  const field = await get('SELECT * FROM form_fields WHERE id = ?', [req.params.id]);
  if (!field) return res.redirect('/admin/form-fields');
  await run('UPDATE form_fields SET required = ? WHERE id = ?', [field.required ? 0 : 1, req.params.id]);
  res.redirect('/admin/form-fields');
}

async function moveFieldUp(req, res) {
  const field = await get('SELECT * FROM form_fields WHERE id = ?', [req.params.id]);
  if (!field) return res.redirect('/admin/form-fields');
  const previous = await get('SELECT * FROM form_fields WHERE sort_order < ? ORDER BY sort_order DESC, id DESC LIMIT 1', [field.sort_order || 0]);
  if (previous) {
    await run('UPDATE form_fields SET sort_order = ? WHERE id = ?', [field.sort_order || 0, previous.id]);
    await run('UPDATE form_fields SET sort_order = ? WHERE id = ?', [previous.sort_order || 0, field.id]);
  }
  res.redirect('/admin/form-fields');
}

async function moveFieldDown(req, res) {
  const field = await get('SELECT * FROM form_fields WHERE id = ?', [req.params.id]);
  if (!field) return res.redirect('/admin/form-fields');
  const next = await get('SELECT * FROM form_fields WHERE sort_order > ? ORDER BY sort_order ASC, id ASC LIMIT 1', [field.sort_order || 0]);
  if (next) {
    await run('UPDATE form_fields SET sort_order = ? WHERE id = ?', [field.sort_order || 0, next.id]);
    await run('UPDATE form_fields SET sort_order = ? WHERE id = ?', [next.sort_order || 0, field.id]);
  }
  res.redirect('/admin/form-fields');
}

async function reorderFormFields(req, res) {
  const order = Array.isArray(req.body.order) ? req.body.order : [];
  const ids = order.map(id => Number(id)).filter(Number.isFinite);

  if (!ids.length) {
    return res.redirect('/admin/form-fields');
  }

  for (let i = 0; i < ids.length; i++) {
    await run('UPDATE form_fields SET sort_order = ? WHERE id = ?', [i + 1, ids[i]]);
  }

  res.redirect('/admin/form-fields');
}

async function updateFieldOptions(req, res) {
  const { options } = req.body;
  await run('UPDATE form_fields SET options = ? WHERE id = ?', [options || null, req.params.id]);
  res.redirect('/admin/form-fields');
}

async function deleteFormField(req, res) {
  await run('DELETE FROM form_fields WHERE id = ?', [req.params.id]);
  const remaining = await all('SELECT * FROM form_fields ORDER BY sort_order ASC, id ASC');
  for (let i = 0; i < remaining.length; i++) {
    await run('UPDATE form_fields SET sort_order = ? WHERE id = ?', [i + 1, remaining[i].id]);
  }
  res.redirect('/admin/form-fields');
}

async function settingsPage(req, res) {
  const settings = await all('SELECT * FROM settings');
  const data = {};
  for (const row of settings) data[row.key] = row.value;
  const companyName = await getSetting('company_name');
  res.render('pages/settings', { data, companyName });
}

async function updateSettings(req, res) {
  const keys = ['company_name', 'form_title', 'success_message'];
  for (const key of keys) {
    await run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, req.body[key] || '']);
  }
  res.redirect('/admin/settings');
}

async function sharePage(req, res) {
  const companyName = await getSetting('company_name');
  const formUrl = `${process.env.BASE_URL || 'http://localhost:3000'}`;
  const qrImage = await qrcode.toDataURL(formUrl);
  res.render('pages/share', { companyName, formUrl, qrImage });
}

async function exportCsv(req, res) {
  const applicants = await all('SELECT * FROM applicants ORDER BY created_at DESC');
  const rows = applicants.map(app => ({
    application_id: app.application_id,
    full_name: app.full_name,
    email: app.email,
    mobile: app.mobile,
    address: app.address,
    applied_position: app.applied_position,
    created_at: app.created_at
  }));
  const header = Object.keys(rows[0] || {}).join(',');
  const body = rows.map(row => Object.values(row).map(v => `"${String(v || '').replaceAll('"', '""')}"`).join(',')).join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="applicants.csv"');
  res.send(`${header}\n${body}`);
}

async function exportExcel(req, res) {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Applicants');
  worksheet.columns = [
    { header: 'Application ID', key: 'application_id', width: 20 },
    { header: 'Name', key: 'full_name', width: 30 },
    { header: 'Email', key: 'email', width: 30 },
    { header: 'Mobile', key: 'mobile', width: 20 },
    { header: 'Address', key: 'address', width: 40 },
    { header: 'Position', key: 'applied_position', width: 30 },
    { header: 'Submission Date', key: 'created_at', width: 25 }
  ];
  const applicants = await all('SELECT * FROM applicants ORDER BY created_at DESC');
  applicants.forEach(app => worksheet.addRow(app));
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="applicants.xlsx"');
  await workbook.xlsx.write(res);
  res.end();
}

async function getSetting(key) {
  const row = await get('SELECT value FROM settings WHERE key = ?', [key]);
  return row ? row.value : '';
}

module.exports = {
  loginPage,
  login,
  logout,
  dashboard,
  applicantDetails,
  deleteApplication,
  downloadFile,
  previewFile,
  formFieldsPage,
  addFormField,
  toggleFieldActive,
  toggleFieldRequired,
  moveFieldUp,
  moveFieldDown,
  reorderFormFields,
  updateFieldOptions,
  deleteFormField,
  settingsPage,
  updateSettings,
  sharePage,
  exportCsv,
  exportExcel
};
