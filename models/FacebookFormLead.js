module.exports = (sequelize, DataTypes) => {
  const FacebookFormLead = sequelize.define(
    'FacebookFormLead',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV1,
        allowNull: false,
        primaryKey: true,
      },
      facebookAdId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'FacebookAds',
          key: 'id',
        },
      },
      leadGenFormId: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      surname: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      phone: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      email: {
        type: DataTypes.STRING,
        allowNull: true,
        validate: {
          isEmail: {
            msg: 'Must be a valid email address',
          },
        },
      },
      leadId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'Leads',
          key: 'id',
        },
      },
    },
    {}
  );

  FacebookFormLead.associate = function (models) {
    FacebookFormLead.belongsTo(models.FacebookAd, {
      foreignKey: 'facebookAdId',
      as: 'facebookAd',
    });
    FacebookFormLead.belongsTo(models.Lead, {
      foreignKey: 'leadId',
      as: 'lead',
    });
  };

  return FacebookFormLead;
};
