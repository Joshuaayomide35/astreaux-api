module.exports = (sequelize, DataTypes) => {
  const FeatureUsage = sequelize.define(
    'FeatureUsage',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV1,
        primaryKey: true,
      },
      subscriptionId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'Subscriptions',
          key: 'id',
        },
      },
      featureId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'PlanFeatures',
          key: 'id',
        },
      },
      currentUsage: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
      },
    },
    {
      defaultScope: {
        include: ['subscription', 'feature'],
      },
      indexes: [
        {
          unique: true,
          fields: ['subscriptionId', 'featureId'],
        },
      ],
    }
  );

  FeatureUsage.associate = function (models) {
    FeatureUsage.belongsTo(models.Subscription, {
      foreignKey: 'subscriptionId',
      as: 'subscription',
    });
    FeatureUsage.belongsTo(models.PlanFeature, {
      foreignKey: 'featureId',
      as: 'feature',
    });
  };

  FeatureUsage.checkAndUpdateUsage = async function (
    subscriptionId,
    featureId,
    usageIncrement = 1,
    options = {}
  ) {
    const { transaction: existingTransaction, lock = true } = options;

    const transaction = existingTransaction || (await sequelize.transaction());

    try {
      const featureUsage = await this.findOne({
        where: { subscriptionId, featureId },
        include: [
          {
            model: sequelize.models.PlanFeature,
            as: 'feature',
          },
        ],
        transaction,
        lock: lock ? transaction.LOCK.UPDATE : null,
      });

      if (featureUsage.feature.value === null) {
        if (!existingTransaction) await transaction.commit();
        return {
          allowed: true,
          remainingLimit: null,
          currentUsage: featureUsage.currentUsage + usageIncrement,
        };
      }

      const newUsage = featureUsage.currentUsage + usageIncrement;
      const isAllowed = newUsage <= featureUsage.feature.value;

      if (isAllowed) {
        await featureUsage.increment('currentUsage', {
          by: usageIncrement,
          transaction,
        });

        if (!existingTransaction) await transaction.commit();

        return {
          allowed: true,
          remainingLimit: featureUsage.feature.value - newUsage,
          currentUsage: newUsage,
        };
      }
      if (!existingTransaction) await transaction.commit();

      return {
        allowed: false,
        remainingLimit: 0,
        currentUsage: featureUsage.currentUsage,
      };
    } catch (error) {
      if (!existingTransaction) await transaction.rollback();
      throw error;
    }
  };

  return FeatureUsage;
};
