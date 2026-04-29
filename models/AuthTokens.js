module.exports = (sequelize, DataTypes) => {
  /**
   * @typedef {object} AuthToken
   * @property {string} id
   * @property {string} accessToken
   * @property {string} refreshToken
   * @property {Date} expiredTime
   * @property {string} createdAt - ISO Date
   * @property {string} updatedAt - ISO Date
   */
  const AuthToken = sequelize.define(
    'AuthToken',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        allowNull: false,
        primaryKey: true,
      },
      accessToken: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      refreshToken: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      expiredTime: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      service: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: 'Users',
          key: 'id',
        },
      },
    },
    {}
  );

  AuthToken.associate = function (models) {
    AuthToken.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
  };

  return AuthToken;
};
