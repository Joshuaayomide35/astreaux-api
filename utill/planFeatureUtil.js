const { FeatureUsage, Agent } = require('../models');

const getUserFeaturesByName = (user, featureName) => {
  const { subscriptionPlan } = user.subscription;

  if (!subscriptionPlan || !subscriptionPlan.features) {
    return null;
  }
  const feature = subscriptionPlan.features.find((f) => f.name === featureName);
  if (!feature) {
    return null;
  }
  return feature;
};
const getFeatureUsage = async (subscriptionId, feature, userId) => {
  const featureId = feature.id;
  const featureUsage = await FeatureUsage.findOne({
    where: { subscriptionId, featureId },
  });
  if (feature.name.toLowerCase().includes('agent')) {
    const countAgents = await Agent.count({
      where: { userId },
    });
    if (countAgents !== featureUsage.currentUsage) {
      featureUsage.currentUsage = countAgents;
      await featureUsage.save();
    }
  }
  return featureUsage.currentUsage;
};
const checkUserFeatureLimits = async (subscriptionId, feature, userId) => {
  if (!feature) return false;
  if (!feature.value) return true;

  const usage = await getFeatureUsage(subscriptionId, feature, userId);

  return usage < feature.value;
};
const updateFeatureUsage = async (user, featureName, incrementBy = 1) => {
  const { subscription } = user;
  if (!subscription || !subscription.id) {
    return false;
  }
  const feature = getUserFeaturesByName(user, featureName);
  if (!feature) {
    return false;
  }
  const { id: subscriptionId } = subscription;
  const { id: featureId } = feature;

  await FeatureUsage.increment('currentUsage', {
    by: incrementBy,
    where: { subscriptionId, featureId },
  });
  return true;
};
const resetFeatureUsage = async (user, featureName) => {
  const { subscription } = user;
  if (!subscription || !subscription.id) {
    return false;
  }
  const feature = getUserFeaturesByName(user, featureName);
  if (!feature) {
    return false;
  }
  const { id: subscriptionId } = subscription;
  const { id: featureId } = feature;

  await FeatureUsage.update(
    { currentUsage: 0 },
    { where: { subscriptionId, featureId } }
  );
  return true;
};

module.exports = {
  checkUserFeatureLimits,
  getUserFeaturesByName,
  updateFeatureUsage,
  resetFeatureUsage,
};
