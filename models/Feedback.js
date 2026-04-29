module.exports = (sequelize, DataTypes) => {
  const Feedback = sequelize.define('Feedback', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
    },
    userId: { type: DataTypes.UUID, allowNull: true },
    message: { type: DataTypes.STRING(1024), allowNull: false },
    title: { type: DataTypes.STRING(128), allowNull: false },
  });
  Feedback.associate = function (models) {
    Feedback.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
  };
  return Feedback;
};
