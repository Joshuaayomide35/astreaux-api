/**
 * @typedef {object} Chat
 * @property {string} id - Unique identifier for the chat
 * @property {string} leadId - ID of lead associated with the chat
 * @property {string} campaignId - Content of campaign associated with the chat
 * @property {string} platform - Chat platform
 * @property {string} responseType - Response type of the chat (BOT or MANAGER)
 */
module.exports = (sequelize, DataTypes) => {
  const Chat = sequelize.define(
    'Chat',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV1,
        allowNull: false,
        primaryKey: true,
      },
      leadId: {
        type: DataTypes.UUID,
        allowNull: false,
        unique: false,
      },
      campaignId: {
        type: DataTypes.UUID,
        allowNull: false,
        unique: false,
      },
      platform: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      responseType: {
        type: DataTypes.ENUM('BOT', 'MANAGER'),
        defaultValue: 'BOT',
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

  Chat.associate = function (models) {
    Chat.belongsTo(models.Lead, { foreignKey: 'leadId' });
    Chat.belongsTo(models.Campaign, { foreignKey: 'campaignId' });
    Chat.hasMany(models.Message, { foreignKey: 'chatId' });
  };

  return Chat;
};
