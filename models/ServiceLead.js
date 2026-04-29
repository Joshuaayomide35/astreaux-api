/**
 * @typedef {object} ServiceLead
 * @property {string} id - Unique identifier for the lead
 * @property {string} serviceId - Id of the service associated with the lead
 * @property {string} leadId - id of the Lead
 * @property {string} service - Name of the service
 */
module.exports = (sequelize, DataTypes) => {
  const ServiceLead = sequelize.define(
    'ServiceLead',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        allowNull: false,
        primaryKey: true,
      },
      serviceId: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      leadId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      service: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      campaignId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
    },
    {}
  );
  ServiceLead.associate = function (models) {
    ServiceLead.belongsTo(models.Campaign, {
      foreignKey: 'campaignId',
      as: 'campaign',
    });
    ServiceLead.belongsTo(models.Lead, {
      foreignKey: 'leadId',
      as: 'lead',
    });
  };
  return ServiceLead;
};
