const Imap = require('imap');
const EventEmitter = require('events');
const iconv = require('iconv-lite');
const logger = require('../../../config/logger');

class ImapService extends EventEmitter {
  constructor() {
    super();
    this.connections = new Map();
  }

  static getInstance() {
    if (!this.instance) {
      this.instance = new ImapService();
    }
    return this.instance;
  }

  async addConnection(options) {
    const { user, password, host, port, tls, campaignId } = options;
    const key = `${user}:${campaignId}`;

    if (this.connections.has(key)) {
      throw new Error(`Connection for ${key} already exists`);
    }

    const imap = new Imap({
      user,
      password,
      host,
      port,
      tls,
      tlsOptions: {
        rejectUnauthorized: false,
      },
    });

    return new Promise((resolve, reject) => {
      imap.once('ready', () => {
        imap.openBox('INBOX', false, (err, box) => {
          if (err) {
            reject(
              new Error(`Error opening mailbox for ${key}: ${err.message}`)
            );
            return;
          }
          this.startIdleMode(imap, key);
          this.connections.set(key, imap);
          resolve(`Connection added for ${key}`);
        });
      });

      imap.once('error', (err) => {
        reject(new Error(`IMAP error for ${key}: ${err.message}`));
      });

      imap.once('end', () => {
        this.connections.delete(key);
        reject(new Error(`Connection ended for ${key}`));
      });

      imap.connect();
    });
  }

  startIdleMode(imap, key) {
    imap.on('mail', (numNewMsgs) => {
      logger.info(
        `New message received for ${key}. Number of new messages: ${numNewMsgs}`
      );
      this.onNewMessage(key);
    });
  }

  removeConnection(user, campaignId) {
    const key = `${user}:${campaignId}`;
    const imap = this.connections.get(key);

    if (imap) {
      imap.end();
      logger.info(`Connection removed for ${key}`);
    } else {
      logger.info(`No connection found for ${key}`);
    }
  }

  stopAllConnections() {
    this.connections.forEach((imap, key) => {
      imap.end();
      logger.info(`Connection stopped for ${key}`);
    });
  }

  removeAllConnections() {
    this.stopAllConnections();
    this.connections.clear();
    logger.info('All connections removed');
  }

  onNewMessage(key) {
    const imap = this.connections.get(key);
    if (!imap) {
      return;
    }

    const fetchOptions = {
      bodies: ['HEADER', 'TEXT'],
      markSeen: false,
    };

    imap.search(['UNSEEN'], (err, results) => {
      if (err) {
        return;
      }

      if (results.length === 0) {
        return;
      }

      const lastMessageId = results[results.length - 1];

      const fetchStream = imap.fetch([lastMessageId], fetchOptions);

      fetchStream.on('message', (msg) => {
        const message = {};

        msg.on('body', (stream, info) => {
          let buffer = '';
          stream.on('data', (chunk) => {
            buffer += chunk.toString('binary');
          });

          stream.once('end', () => {
            if (info.which === 'TEXT') {
              const textParts = buffer.split('--');
              const plainTextPart = textParts.find((part) =>
                part.includes('Content-Type: text/plain')
              );
              if (plainTextPart) {
                const charset = plainTextPart.match(/charset="?([^"]*)"?/i)[1];
                const regExpMatchArray = plainTextPart.match(
                  /Content-Transfer-Encoding: ([\w-]+)/i
                );
                const encoding = regExpMatchArray
                  ? regExpMatchArray[1]
                  : 'UTF-8';
                let decodedText = '';

                if (encoding === 'base64') {
                  const base64Text = plainTextPart
                    .split(/Content-Transfer-Encoding: base64[\r\n]+/i)[1]
                    .trim();
                  decodedText = Buffer.from(base64Text, 'base64').toString(
                    'binary'
                  );
                  message.text = iconv.decode(
                    Buffer.from(decodedText, 'binary'),
                    charset
                  );
                } else {
                  decodedText = plainTextPart.split('"')[2].trim();
                  message.text = decodedText;
                }

                // decodedText = decodedText.replace(/\r\n|\r|\n/g, '\n');
              }
            } else if (info.which === 'HEADER') {
              const headers = Imap.parseHeader(buffer);
              message.from = headers.from ? headers.from[0] : '';
              message.to = headers.to ? headers.to[0] : '';
              message.subject = headers.subject ? headers.subject[0] : '';
            }
          });
        });

        msg.once('end', () => {
          const parsedMessage = {
            from: message.from,
            to: message.to,
            subject: message.subject,
            text: message.text,
          };

          // processNewEmail(parsedMessage, key); //TODO: Email
        });
      });

      fetchStream.once('error', (err) => {
        // nothing TODO
      });

      fetchStream.once('end', () => {
        // nothing
      });
    });
  }
}

module.exports = ImapService;
