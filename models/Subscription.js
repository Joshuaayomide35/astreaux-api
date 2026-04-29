module.exports = (sequelize, DataTypes) => {
  /**
   * @typedef {object} Subscription
   * @property {string} id
   * @property {string} stripeSubscriptionId
   * @property {string} userId
   * @property {string} createdAt - ISO Date
   * @property {string} updatedAt - ISO Date
   */
  const Subscription = sequelize.define(
    'Subscription',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV1,
        allowNull: false,
        primaryKey: true,
      },
      stripeSubscriptionId: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      subscriptionPlanId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'SubscriptionPlans',
          key: 'id',
        },
      },
      userId: {
        type: DataTypes.UUID,
        references: {
          model: 'Users',
          key: 'id',
        },
        allowNull: false,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      invoiceHosted: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      invoicePdf: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    },
    {
      defaultScope: {
        where: { isActive: true },
      },
      scopes: {
        all: {
          include: { all: true },
        },
      },
    }
  );
  Subscription.associate = function (models) {
    Subscription.belongsTo(models.SubscriptionPlan, {
      foreignKey: 'subscriptionPlanId',
      as: 'subscriptionPlan',
    });
    Subscription.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'user',
    });
  };

  return Subscription;
};
