const express = require('express');
const passport = require('passport');
const passportJwt = require('passport-jwt');
const { SECRET_KEY } = require('./constants');
const { User } = require('../models');
const session = require('express-session');

module.exports = function (app) {
  function extractJwtToken(req, res, next) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(11); // Вирізати "Bearer " з початку рядка
      req.token = token;
    }
    if (authHeader && authHeader.startsWith('JWT ')) {
      const token = authHeader.substring(4); // Вирізати "Bearer " з початку рядка
      req.token = token;
    }
    next();
  }

  app.use(extractJwtToken);

  passport.use(
    'jwt',
    new passportJwt.Strategy(
      {
        jwtFromRequest: passportJwt.ExtractJwt.fromExtractors([
          (req) => req.token,
        ]),
        secretOrKey: SECRET_KEY,
        session: false,
      },
      (payload, done) => done(null, payload)
    )
  );

  passport.serializeUser((user, done) => {
    done(null, user.id);
  });

  passport.deserializeUser((id, done) => {
    User.findByPk(id)
      .then((user) => done(null, user))
      .catch((err) => done(err));
  });
  app.use(
    session({
      secret: 'your_secret_key',
      resave: false,
      saveUninitialized: false,
    })
  );

  app.use(passport.initialize());
  app.use(passport.session()); // Use session support for passport
};
