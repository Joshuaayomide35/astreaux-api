module.exports = (sequelize, DataTypes) => {
  /**
   * @typedef {object} SubscriptionPlan
   * @property {string} id
   * @property {string} stripePlanId.required
   * @property {string} name.required
   * @property {string} description.required
   * @property {integer} price.required
   * @property {string} interval.required
   * @property {boolean} isActive
   * @property {integer} trialPeriodDays
   * @property {boolean} isTrialPeriodAllowed.required
   * @property {string} createdAt - ISO Date
   * @property {string} updatedAt - ISO Date
   */
  const SubscriptionPlan = sequelize.define(
    'SubscriptionPlan',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV1,
        allowNull: false,
        primaryKey: true,
      },
      stripeSubscriptionPlanId: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      type: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      description: {
        type: DataTypes.STRING,
      },
      price: {
        type: DataTypes.NUMBER,
        allowNull: false,
      },
      interval: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      trialPeriodDays: {
        type: DataTypes.INTEGER,
        validate: {
          min: 0,
        },
      },
      isTrialPeriodAllowed: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      // Added 8/28 - Chris
      internalOnly: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    },
    {
      defaultScope: {
        where: { isActive: true },
        include: [{ association: 'features', order: [['position', 'ASC']] }],
      },
      scopes: {},
    }
  );

  SubscriptionPlan.associate = function (models) {
    SubscriptionPlan.hasMany(models.PlanFeature, {
      foreignKey: 'subscriptionPlanId',
      as: 'features',
    });
  };
  return SubscriptionPlan;
};
