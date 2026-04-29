/**
 * @typedef {object} CampaignLeads
 * @property {string} id
 * @property {string} campaignId
 * @property {string} leadId
 */
module.exports = (sequelize, DataTypes) => {
  const CampaignLeads = sequelize.define(
    'CampaignLeads',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV1,
        allowNull: false,
        primaryKey: true,
      },
      campaignId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      leadId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        allowNull: false,
      },
    },
    {
      defaultScope: {
        where: {
          isActive: true,
        },
      },
      scopes: {
        all: {
          where: {},
        },
      },
    }
  );

  CampaignLeads.associate = function (models) {
    // Define associations here
    CampaignLeads.belongsTo(models.Campaign, {
      foreignKey: 'campaignId',
      as: 'campaign',
    });
    CampaignLeads.belongsTo(models.Lead, { foreignKey: 'leadId', as: 'lead' });
  };

  return CampaignLeads;
};
