# Internal Recruitment Form Portal

Create a complete, production-ready internal recruitment portal using **Node.js**, **Express.js**, **SQLite**, **Bootstrap 5**, **HTML**, **CSS**, and **JavaScript**.

The application will be hosted on our **Ubuntu office server** and accessed only through our **internal office network**.

The code should be clean, modular, secure, responsive, and easy to maintain.

---

# Project Goal

Develop an internal web application where applicants can submit job applications and upload documents. HR/Admin can review applications through a dashboard, download resumes, search applicants, and manage all submissions.

Do **NOT** use Google Sheets or any external database.

Use **SQLite** as the local database and store uploaded documents on the local server.

---

# Technology Stack

Backend:

* Node.js
* Express.js

Frontend:

* HTML5
* Bootstrap 5
* Vanilla JavaScript

Database:

* SQLite

Packages:

* Multer (File Upload)
* SQLite3 or Better-SQLite3
* Express Session
* bcrypt
* Helmet
* Express Rate Limit
* UUID
* QRCode
* ExcelJS

---

# Applicant Form

Create a modern, responsive application form.

Fields:

## Personal Information

* Full Name *
* Email Address *
* Mobile Number *
* Address

## Job Information

* Applied Position *

## Documents

* Resume (Required)
* Cover Letter (Optional)
* Other Documents (Optional)

## Validation

Frontend and backend validation.

Requirements:

* Required fields
* Valid email
* Valid phone number
* Maximum upload size: 5 MB
* Allow only PDF, DOC and DOCX files

After successful submission display:

"Your application has been submitted successfully."

Generate a unique Application ID such as:

APP-2026-000001

Display the Application ID on the success page.

---

# File Storage

Use Multer.

Store uploaded files locally.

Folder structure:

uploads/

* resumes/
* cover_letters/
* documents/

Generate unique filenames using UUID.

Never overwrite existing files.

Store only the file path in SQLite.

---

# SQLite Database

Automatically create the database on first run.

Database folder:

database/

recruitment.db

Create the following tables automatically.

## Applicants

Fields:

* id
* application_id
* full_name
* email
* mobile
* address
* applied_position
* resume_path
* cover_letter_path
* document_path
* created_at

## Admin Users

Fields:

* id
* username
* password_hash
* created_at

Create a default admin account on first run.

Admin username and password should be loaded from the .env file.

---

# Admin Dashboard

Protect the dashboard with login authentication.

Dashboard URL:

/admin

---

## Dashboard Home

Display statistics cards.

* Total Applications
* Applications Today
* Applications This Week
* Applications This Month

---

## Applicant Table

Display all applicants.

Columns:

* Application ID
* Name
* Email
* Position
* Submission Date
* Resume
* Actions

Actions:

* View Details
* Download Resume
* Download Cover Letter
* Download Documents
* Delete Application

---

## Applicant Details

When opening an applicant:

Display all submitted information.

Display buttons:

* Preview Resume
* Download Resume
* Preview Cover Letter
* Download Cover Letter
* Preview Other Documents
* Download Other Documents

PDF files should open in the browser.

DOC/DOCX files should download automatically.

---

## Search

Allow searching by:

* Name
* Email
* Mobile Number
* Application ID
* Applied Position

Search should be fast using SQLite queries.

---

## Filters

Filter applications by:

* Applied Position
* Today
* This Week
* This Month

---

## Export

Provide buttons:

* Export to Excel
* Export to CSV

Export all applicant information except passwords.

---

# Share Form

Inside the dashboard create a "Share Form" page.

Display:

* Current Form URL
* Copy Link button
* QR Code for the form URL

Generate the QR code automatically.

The QR code should work on phones connected to the office Wi-Fi.

---

# Settings Page

Create a simple settings page.

Allow changing:

* Company Name
* Company Logo
* Form Title
* Success Message

Store these settings in SQLite.

---

# UI Requirements

Use Bootstrap 5.

Create a professional dashboard with:

* Sidebar
* Top Navbar
* Dashboard Cards
* Responsive Tables
* Pagination
* Search Bar
* Toast Notifications
* Loading Spinner
* Confirmation Dialog before Delete

Support desktop and mobile devices.

---

# Security

Implement:

* Helmet
* Rate Limiting
* Input Sanitization
* XSS Protection
* Secure File Upload
* File Type Validation
* File Size Validation
* Secure Sessions
* Password Hashing using bcrypt
* Prevent Directory Traversal

Do not expose uploaded files directly.

Serve files through authenticated download routes.

---

# Project Structure

Use MVC architecture.

Example:

project/

public/

views/

controllers/

routes/

middleware/

models/

services/

config/

database/

uploads/

utils/

app.js

package.json

README.md

.env.example

---

# Code Quality

Requirements:

* Use async/await
* Modular architecture
* Proper comments
* Consistent naming
* Error handling
* Reusable functions
* Clean code
* No duplicate logic

---

# Deployment

The project must run on Ubuntu.

Include instructions for:

* npm install
* Creating .env
* Starting the server
* Running with PM2
* Configuring Nginx reverse proxy

---

# Future Ready

Structure the code so future features can be added easily, such as:

* Application Status (Pending, Reviewed, Shortlisted, Rejected)
* HR Notes
* Interview Scheduling
* Email Notifications
* Multiple Job Forms
* Multiple Admin Users

These features do not need to be implemented now, but the architecture should support them.

---

# Final Requirement

Generate a **fully functional, production-ready project** with all pages, backend logic, SQLite integration, authentication, file uploads, responsive UI, and complete documentation.

The project should be ready to run after installing dependencies and configuring the `.env` file, without requiring significant manual coding.
