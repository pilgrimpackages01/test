const { get, run, all } = require('../config/db');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

async function getFormFields() {
  return await all('SELECT * FROM form_fields WHERE active = 1 ORDER BY id ASC');
}

async function getSetting(key) {
  const row = await get('SELECT value FROM settings WHERE key = ?', [key]);
  return row ? row.value : '';
}

async function showForm(req, res) {
  try {
    const formFields = await getFormFields();
    const formTitle = await getSetting('form_title');
    const companyName = await getSetting('company_name');
    const successMessage = await getSetting('success_message');

    res.render('pages/form', {
      formFields,
      formTitle,
      companyName,
      successMessage,
      error: null
    });
  } catch (error) {
    console.error(error);
    res.status(500).send('Failed to load form');
  }
}

async function submitApplication(req, res) {
  try {
    const formFields = await getFormFields();
    const files = req.files || [];
    const body = req.body || {};
    const customFields = [];

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^[+]?[-\d\s()]{7,}$/;

    for (const field of formFields) {
      if (field.type !== 'file' && body[field.name] !== undefined) {
        if (field.name !== 'full_name' && field.name !== 'email' && field.name !== 'mobile' && field.name !== 'address' && field.name !== 'applied_position') {
          customFields.push({ name: field.name, value: body[field.name] });
        }
      }
    }

    const fileFields = formFields.filter(field => field.type === 'file');
    const uploadedFiles = {};
    for (const file of files) {
      uploadedFiles[file.fieldname] = file;
    }

    const missingRequired = [];
    for (const field of formFields) {
      if (!field.required) continue;
      if (field.type === 'file') {
        if (!uploadedFiles[field.name]) {
          missingRequired.push(field.label || field.name);
        }
      } else {
        const value = String(body[field.name] || '').trim();
        if (!value) {
          missingRequired.push(field.label || field.name);
        }
      }
    }

    if (missingRequired.length > 0) {
      const formTitle = await getSetting('form_title');
      const companyName = await getSetting('company_name');
      return res.status(400).render('pages/form', {
        formFields,
        formTitle,
        companyName,
        successMessage: await getSetting('success_message'),
        error: 'Please provide all required fields and upload valid files.'
      });
    }

    if (body.email && !emailRegex.test(body.email)) {
      const formTitle = await getSetting('form_title');
      const companyName = await getSetting('company_name');
      return res.status(400).render('pages/form', {
        formFields,
        formTitle,
        companyName,
        successMessage: await getSetting('success_message'),
        error: 'Please enter a valid email address.'
      });
    }

    if (body.mobile && !phoneRegex.test(body.mobile)) {
      const formTitle = await getSetting('form_title');
      const companyName = await getSetting('company_name');
      return res.status(400).render('pages/form', {
        formFields,
        formTitle,
        companyName,
        successMessage: await getSetting('success_message'),
        error: 'Please enter a valid phone number.'
      });
    }

    const applicationId = `APP-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 900000) + 100000)}`;

    const resumeFile = uploadedFiles.resume;
    const coverFile = uploadedFiles.cover_letter;
    const documentFile = uploadedFiles.documents;

    await run(
      'INSERT INTO applicants (application_id, full_name, email, mobile, address, applied_position, resume_path, cover_letter_path, document_path, custom_fields, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        applicationId,
        body.full_name || '',
        body.email || '',
        body.mobile || '',
        body.address || '',
        body.applied_position || '',
        resumeFile ? resumeFile.path.replace(/\\/g, '/') : null,
        coverFile ? coverFile.path.replace(/\\/g, '/') : null,
        documentFile ? documentFile.path.replace(/\\/g, '/') : null,
        JSON.stringify(customFields),
        new Date().toISOString()
      ]
    );

    res.redirect(`/success/${applicationId}`);
  } catch (error) {
    console.error(error);
    res.status(500).send('Application submission failed.');
  }
}

async function successPage(req, res) {
  try {
    const { applicationId } = req.params;
    const message = await getSetting('success_message');
    res.render('pages/success', { applicationId, message });
  } catch (error) {
    console.error(error);
    res.status(500).send('Failed to load success page');
  }
}

module.exports = {
  showForm,
  submitApplication,
  successPage
};
