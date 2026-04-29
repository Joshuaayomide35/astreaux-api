const logger = require('../config/logger');
const { User, Agent } = require('../models');
const {
  getUserFeaturesByName,
  checkUserFeatureLimits,
} = require('../utill/planFeatureUtil');
const { featuresPlanNames } = require('../utill/const');

const featureAccessMiddleware = (featureName) => {
  // eslint-disable-next-line consistent-return
  const middleware = async (req, res, next) => {
    try {
      const { user } = req;
      if (
        user &&
        !user.subscription &&
        featureName === featuresPlanNames.AGENT_PERSONA
      ) {
        const existAgentsCount = await Agent.count({
          where: { userId: user.id },
        });
        if (existAgentsCount >= 1) {
          return res.status(403).json({ message: 'Access to feature denied' });
        }
        return next();
      }
      if (!user || !user.subscription) {
        return res.status(403).json({ message: 'Access to feature denied' });
      }
      const feature = getUserFeaturesByName(user, featureName);

      if (!feature) {
        return res.status(403).json({ message: 'Access to feature denied' });
      }
      const withinLimits = await checkUserFeatureLimits(
        user.subscription.id,
        feature,
        user.id
      );

      if (!withinLimits) {
        return res
          .status(403)
          .json({ message: 'Feature usage limits exceeded' });
      }
      next();
    } catch (error) {
      logger.error(`Error in feature access middleware: ${error}`);
      return res.status(500).json({ message: 'Internal server error' });
    }
  };
  middleware.checkAccess = async (userId, user = null) => {
    user = user || (await User.findByPk(userId));

    if (!user || !user.subscription) {
      return false;
    }

    const feature = getUserFeaturesByName(user, featureName);
    const withinLimits = await checkUserFeatureLimits(
      user.subscription.id,
      feature,
      userId
    );

    return !!feature && withinLimits;
  };

  return middleware;
};

module.exports = featureAccessMiddleware;
