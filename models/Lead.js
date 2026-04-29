module.exports = (sequelize, DataTypes) => {
  const Lead = sequelize.define(
    'Lead',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV1,
        allowNull: false,
        primaryKey: true,
      },
      customerId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      city: {
        type: DataTypes.STRING,
      },
      email: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      firstname: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      lastname: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      company: {
        type: DataTypes.STRING,
      },
      phone: {
        type: DataTypes.STRING,
      },
      jobtitle: {
        type: DataTypes.STRING,
      },
      state: {
        type: DataTypes.STRING,
      },
      facebook: {
        type: DataTypes.STRING,
      },
      instagram: {
        type: DataTypes.STRING,
      },
      origin: {
        type: DataTypes.STRING,
        defaultValue: 'Manual',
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

  Lead.associate = function (models) {
    Lead.belongsTo(models.User, { foreignKey: 'customerId' });
    Lead.belongsToMany(models.Tag, {
      through: 'LeadTags',
      foreignKey: 'leadId',
      otherKey: 'tagId',
    });
    Lead.hasMany(models.ServiceLead, {
      foreignKey: 'leadId',
      as: 'serviceLeads',
    });
    Lead.hasMany(models.FacebookFormLead, {
      foreignKey: 'leadId',
      as: 'facebookFormLeads',
    });
  };

  return Lead;
};
