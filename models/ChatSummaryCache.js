/**
 * @typedef {object} ChatSummaryCache
 * @property {string} id - Unique identifier for the cache entry
 * @property {string} lastMessageDate - last message date in the chat
 * @property {string} summaryText - summary text for the chat
 * @property {string} chatId - Chat id
 */
module.exports = (sequelize, DataTypes) => {
  const ChatSummaryCache = sequelize.define(
    'ChatSummaryCache',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV1,
        allowNull: false,
        primaryKey: true,
      },
      lastMessageDate: {
        type: DataTypes.DATE,
        allowNull: false,
        unique: false,
      },
      summaryText: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: false,
      },
      chatId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
    },
    {}
  );

  ChatSummaryCache.associate = function (models) {
    ChatSummaryCache.belongsTo(models.Chat, { foreignKey: 'chatId' });
  };

  return ChatSummaryCache;
};
