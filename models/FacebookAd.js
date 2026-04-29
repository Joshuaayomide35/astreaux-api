module.exports = (sequelize, DataTypes) => {
  const FacebookAd = sequelize.define(
    'FacebookAd',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV1,
        allowNull: false,
        primaryKey: true,
      },
      facebookAdId: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      facebookAdName: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'Campaign',
      },
      facebookCreativeId: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      campaignId: {
        type: DataTypes.UUID,
        allowNull: false,
        validate: {
          isUUID: {
            args: 1,
            msg: 'Invalid campaign ID',
          },
        },
        references: {
          model: 'Campaigns',
          key: 'id',
        },
      },
      accountCredentialsId: {
        type: DataTypes.UUID,
        validate: {
          isUUID: {
            args: 4,
            msg: 'Invalid account credentials ID',
          },
        },
        allowNull: false,
        references: {
          model: 'ServiceKeys',
          key: 'id',
        },
      },
      pageCredentialsId: {
        type: DataTypes.UUID,
        allowNull: false,
        validate: {
          isUUID: {
            args: 4,
            msg: 'Invalid page credentials ID',
          },
        },
        references: {
          model: 'ServiceKeys',
          key: 'id',
        },
      },
      adMessage: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      adName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      adLink: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      leadGenFormId: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      allowedPlatforms: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        allowNull: true,
        defaultValue: [],
      },
    },
    {}
  );

  FacebookAd.associate = function (models) {
    FacebookAd.belongsTo(models.ServiceKey, {
      foreignKey: 'accountCredentialsId',
      as: 'accountCredentials',
    });
    FacebookAd.belongsTo(models.ServiceKey, {
      foreignKey: 'pageCredentialsId',
      as: 'pageCredentials',
    });
    FacebookAd.belongsTo(models.Campaign, {
      foreignKey: 'campaignId',
      as: 'campaign',
    });
  };

  return FacebookAd;
};
