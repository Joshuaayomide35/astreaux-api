module.exports = (sequelize, DataTypes) => {
  const PlanFeature = sequelize.define(
    'PlanFeature',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV1,
        allowNull: false,
        primaryKey: true,
      },
      subscriptionPlanId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'SubscriptionPlans',
          key: 'id',
        },
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      value: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      position: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      description: {
        type: DataTypes.STRING,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
    },
    {
      defaultScope: {
        where: { isActive: true },
        attributes: {
          exclude: ['createdAt', 'updatedAt', 'subscriptionPlanId', 'isActive'],
        },
        order: [['position', 'ASC']],
      },
      scopes: {
        all: {
          include: { all: true },
          order: [['position', 'ASC']],
        },
        withInactive: {
          attributes: {
            exclude: ['createdAt', 'updatedAt'],
          },
          order: [['position', 'ASC']],
        },
      },
    }
  );

  PlanFeature.associate = function (models) {
    PlanFeature.belongsTo(models.SubscriptionPlan, {
      foreignKey: 'subscriptionPlanId',
      as: 'subscriptionPlan',
    });
    PlanFeature.hasMany(models.FeatureUsage, {
      foreignKey: 'featureId',
      as: 'featureUsage',
    });
  };

  return PlanFeature;
};
