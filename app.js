const express = require('express');

const { join } = require('path');
const configure = require('./config');
const sequelize = require('./config/db');
const routes = require('./routes');
const defaultErrorHandler = require('./helpers/defaultErrorHandler');
const { runJobs } = require('./services/schedule-service');
const logger = require('./config/logger');
const sockets = require('./services/sockets/index');
const http = require('http');
const socketIo = require('socket.io');

const app = express();

const server = http.createServer(app);
const io = socketIo(server, {
  path: '/socket.io',
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

app.use((req, res, next) => {
  req.io = io;
  return next();
});

sockets(io);

configure(app);
app.use('/api', routes);
app.use(defaultErrorHandler);
app.use('/public', express.static(join(__dirname, 'public')));

runJobs();

sequelize.authenticate().then(() => {
  server.listen(process.env.PORT, () => {
    // eslint-disable-next-line no-console
    logger.info(`  Server Listening on port ${server.address().port}`);
  });
});

module.exports = io;
