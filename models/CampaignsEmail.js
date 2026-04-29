module.exports = (sequelize, DataTypes) => {
  /**
   * @typedef {object} CampaignEmail
   * @property {string} id
   * @property {string} type
   * @property {string} email
   * @property {string} password
   * @property {string} campaignId
   * @property {string} isPrimary
   */
  const CampaignsEmail = sequelize.define(
    'CampaignsEmail',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV1,
        allowNull: false,
        primaryKey: true,
      },
      type: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      email: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      password: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      campaignId: {
        type: DataTypes.UUID,
        allowNull: false,
        unique: false,
      },
      isPrimary: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        allowNull: false,
      },
    },
    {}
  );

  CampaignsEmail.associate = function (models) {
    CampaignsEmail.belongsTo(models.Campaign, { foreignKey: 'campaignId' });
  };

  return CampaignsEmail;
};
