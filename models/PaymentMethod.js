module.exports = (sequelize, DataTypes) => {
  /**
   * @typedef {object} PaymentMethod
   * @property {string} id
   * @property {string} userId
   * @property {string} stripePaymentMethodId
   * @property {string} createdAt - ISO Date
   * @property {string} updatedAt - ISO Date
   */
  const PaymentMethod = sequelize.define(
    'PaymentMethod',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV1,
        allowNull: false,
        primaryKey: true,
      },
      userId: {
        type: DataTypes.UUID,
        references: {
          model: 'Users',
          key: 'id',
        },
        allowNull: false,
      },
      stripePaymentMethodId: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      isDefault: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: 'Card',
      },
    },
    {}
  );

  PaymentMethod.associate = function (models) {
    PaymentMethod.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'user',
    });
  };

  return PaymentMethod;
};
