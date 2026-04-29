module.exports = (sequelize, DataTypes) => {
  const CampaignAttachmentData = sequelize.define(
    'CampaignAttachmentData',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      campaignId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'Campaigns',
          key: 'id',
        },
      },
      data: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
    },
    {}
  );

  CampaignAttachmentData.associate = function (models) {
    CampaignAttachmentData.belongsTo(models.Campaign, {
      foreignKey: 'campaignId',
      as: 'campaign',
    });
  };

  return CampaignAttachmentData;
};
