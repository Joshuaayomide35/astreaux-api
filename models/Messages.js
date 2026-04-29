/**
 * @typedef {object} Message
 * @property {string} id - Unique identifier for the chat
 * @property {string} chatId - Id of the chat
 * @property {string} text - Text of the message
 * @property {string} sender - Sender of the message
 * @property {string} isSeen - Is customer seen the message
 * @property {string} isNew - Is new message
 */
module.exports = (sequelize, DataTypes) => {
  const Message = sequelize.define(
    'Message',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV1,
        allowNull: false,
        primaryKey: true,
      },
      chatId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      text: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      sender: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      isSeen: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        allowNull: false,
      },
      isNew: { type: DataTypes.BOOLEAN, defaultValue: true, allowNull: false },
      serviceId: { type: DataTypes.STRING, allowNull: true },
    },
    {
      defaultScope: {
        order: [['createdAt', 'ASC']],
      },
    }
  );

  Message.associate = function (models) {
    Message.belongsTo(models.Chat, { foreignKey: 'chatId' });
  };

  return Message;
};
