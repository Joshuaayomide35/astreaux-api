module.exports = (sequelize, DataTypes) => {
  /**
   * @typedef {object} BillingDetail
   * @property {string} id
   * @property {string} name
   * @property {string} email
   * @property {string} country
   * @property {string} companyName
   * @property {string} street
   * @property {string} city
   * @property {string} state
   * @property {string} zipCode
   * @property {string} vatNumber
   * @property {string} additionalInfo
   * @property {string} createdAt - ISO Date
   * @property {string} updatedAt - ISO Date
   */
  const BillingDetail = sequelize.define(
    'BillingDetail',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV1,
        allowNull: false,
        primaryKey: true,
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      email: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      country: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      address: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      companyName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      street: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      city: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      state: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      zipCode: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      vatNumber: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      additionalInfo: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {}
  );
  BillingDetail.associate = function (models) {
    BillingDetail.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'User',
    });
  };
  return BillingDetail;
};
