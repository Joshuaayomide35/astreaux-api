/**
 * @typedef {object} EmailExample
 * @property {string} id - Unique identifier for the email example
 * @property {string} userId - ID of the user associated with the email
 * @property {string} emailText - Content of the email
 */
module.exports = (sequelize, DataTypes) => {
  const EmailExample = sequelize.define(
    'EmailExample',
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
      emailText: {
        type: DataTypes.STRING,
        allowNull: false,
      },
    },
    {}
  );

  EmailExample.associate = function (models) {
    EmailExample.belongsTo(models.User, { foreignKey: 'userId' });
  };

  return EmailExample;
};
