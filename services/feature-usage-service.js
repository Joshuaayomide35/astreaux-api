const { FeatureUsage, User } = require('../models');

const getUserFeatureUsagesByUserId = async (userId) => {
  const user = await User.findByPk(userId);
  if (!user || !user.subscription) return [];
  const subscriptionId = user.subscription.id;
  return await FeatureUsage.findAll({
    where: { subscriptionId },
  });
};
const getFeatureStatsByFeatureByNames = async (userId, featureNames) => {
  const featureUsages = await getUserFeatureUsagesByUserId(userId);
  return featureUsages
    .filter((usage) => featureNames.includes(usage.feature.name))
    .map((usage) => ({
      name: usage.feature.name,
      all: usage.feature.value,
      used: usage.currentUsage,
      remaining: usage.feature.value - usage.currentUsage,
    }));
};
module.exports = {
  getUserFeatureUsagesByUserId,
  getFeatureStatsByFeatureByNames,
};
