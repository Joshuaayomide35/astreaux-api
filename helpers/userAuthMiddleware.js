const passport = require('passport');
const { User } = require('../models');

const userAuthMiddleware = async (req, res, next) => {
  // eslint-disable-next-line consistent-return
  passport.authenticate(
    'jwt',
    { session: false },
    async (err, userJwt, info) => {
      if (err) {
        return res
          .status(500)
          .json({ message: 'Internal Server Error', error: err.message });
      }

      if (!userJwt && !userJwt.id) {
        return res.status(401).json({ message: 'Unauthorized' });
      }
      const user = await User.findByPk(userJwt.id);
      if (!user)
        return res.status(401).json({
          message: `Unauthorized. Invalid JWT token, user with ${userJwt.id} id not found!`,
        });
      req.user = user;

      // --- ADMIN ALLOWLIST START, Chris Added ---
      const INTERNAL_USER_IDS = (process.env.INTERNAL_USER_IDS || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      if (INTERNAL_USER_IDS.includes(user.id)) {
        req.user.isAdmin = true;
      }
      // --- ADMIN ALLOWLIST END ---

      next();
    }
  )(req, res, next);
};
module.exports = userAuthMiddleware;
