function ensureAuthenticated(req, res, next) {
  if (req.session && req.session.user) {
    return next();
  }

  req.session.returnTo = req.originalUrl;
  return res.redirect('/admin/login');
}

module.exports = {
  ensureAuthenticated
};
