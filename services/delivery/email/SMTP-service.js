const nodemailer = require('nodemailer');
const { logger } = require('sequelize/lib/utils/logger');

const sendMessage = async (config, message, sendTo) => {
  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.tls,
    auth: {
      user: config.user,
      pass: config.pass,
    },
  });
  const mailOptions = {
    from: config.user,
    to: sendTo,
    subject: 'Astreaux',
    text: message,
  };
  let sent = false;
  await transporter.sendMail(mailOptions, (error, info) => {
    if (error) {
      logger.error(error);
    } else {
      sent = true;
    }
  });
  return sent;
};

module.exports = {
  sendMessage,
};
