const winston = require('winston');
const { LOG_LEVEL } = require('./constants');

const logger = winston.createLogger({
  level: LOG_LEVEL,
  format: winston.format.combine(
    winston.format.colorize({
      all: true,
      colors: { info: 'green', error: 'red', debug: 'magenta', warn: 'yellow' },
    }),
    winston.format.timestamp({
      format: 'YYYY-MM-DD HH:mm:ss',
    }),
    winston.format.printf((info) => {
      return `${info.timestamp} ${info.level}: ${info.message}`;
    })
  ),
  transports: [new winston.transports.Console()],
});

module.exports = logger;
