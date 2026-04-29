/**
 * @typedef {object} TwilioPhone
 * @property {string} id
 * @property {string} phoneNumber - The phone number in E.164 format
 * @property {string} sid - The Twilio SID for the phone number
 * @property {string} friendlyName - The friendly name for the phone number
 * @property {string} status - The status of the phone number (available, assigned, sold)
 * @property {string} region - The region of the phone number
 * @property {string} capabilities - The capabilities of the phone number (voice, SMS, MMS)
 * @property {Date} purchaseDate - The date the phone number was purchased
 * @property {Date} lastSyncDate - The date the phone number was last synced with Twilio
 */

module.exports = (sequelize, DataTypes) => {
  const TwilioPhone = sequelize.define(
    'TwilioPhone',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV1,
        allowNull: false,
        primaryKey: true,
      },
      phoneNumber: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      sid: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      friendlyName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM('available', 'assigned', 'sold'),
        defaultValue: 'available',
        allowNull: false,
      },
      region: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      capabilities: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      purchaseDate: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      lastSyncDate: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      indexes: [
        {
          unique: true,
          fields: ['phoneNumber'],
        },
        {
          unique: true,
          fields: ['sid'],
        },
      ],
    }
  );

  TwilioPhone.associate = function (models) {
    // A phone number can be associated with a campaign
    TwilioPhone.hasOne(models.Campaign, {
      foreignKey: 'phoneId',
      sourceKey: 'phoneNumber',
      as: 'campaign',
    });
  };

  return TwilioPhone;
};
