/**
 * @typedef {object} MessageTemplate
 * @property {string} id
 * @property {string} userId
 * @property {string} type
 * @property {string} name
 * @property {string} text
 */

module.exports = (sequelize, DataTypes) => {
  const MessageTemplate = sequelize.define(
    'MessageTemplate',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV1,
        allowNull: false,
        primaryKey: true,
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      type: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      text: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
    },
    {}
  );

  MessageTemplate.associate = function (models) {
    // Define associations here
    MessageTemplate.belongsTo(models.User, { foreignKey: 'userId' });
  };

  return MessageTemplate;
};
