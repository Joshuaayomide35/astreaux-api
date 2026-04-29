const { ADMIN_TOKEN } = require('../config/constants');

module.exports = function (req, res, next) {
  if (req.token !== ADMIN_TOKEN) {
    res
      .status(403)
      .json({ message: 'Only admin is allowed to access this route' });
    return;
  }

  next();
};
