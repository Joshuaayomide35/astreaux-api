/**
 * @typedef {object} ServiceKey
 * @property {string} id - Unique identifier for the service key (UUID)
 * @property {string} type - Type of the service key
 * @property {string} service - Service associated with the key
 * @property {string} key - The actual key (up to 500 characters)
 * @property {Date} expiredAt - Expiration date of the key
 * @property {string} objectId - Associated object ID
 * @property {string} campaignId - Associated campaign ID (UUID)
 */
module.exports = (sequelize, DataTypes) => {
  const ServiceKey = sequelize.define(
    'ServiceKey',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        allowNull: false,
        primaryKey: true,
      },
      type: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      service: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      key: {
        type: DataTypes.STRING(500),
        allowNull: false,
      },
      expiredAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      serviceId: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      campaignId: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      isNeedWebhook: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isWebhookSubscribe: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: true,
      },
    },
    {}
  );

  ServiceKey.associate = function (models) {
    ServiceKey.belongsTo(models.Campaign, {
      foreignKey: 'campaignId',
      as: 'campaign',
    });
    ServiceKey.belongsTo(models.Campaign, {
      foreignKey: 'userId',
      as: 'user',
    });
  };

  return ServiceKey;
};
