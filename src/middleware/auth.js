
const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/config');
const userModel = require('../models/userModel');
const AppError = require('../utils/AppError');

function getUserFromToken(token) {
  const payload = jwt.verify(token, jwtSecret, {
    algorithms: ['HS256'],
  });

  const user = userModel.findById(Number(payload.sub));

  if (!user) {
    throw new Error('Пользователь не найден');
  }

  return user;
}

function authenticate(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return next(new AppError(401, 'Требуется авторизация'));
  }

  const token = header.slice(7).trim();

  if (!token) {
    return next(new AppError(401, 'Недействительный или просроченный токен'));
  }

  try {
    req.user = getUserFromToken(token);
    next();
  } catch (error) {
    next(new AppError(401, 'Недействительный или просроченный токен'));
  }
}

function optionalAuth(req, res, next) {
  const header = req.headers.authorization;

  // Токена нет — пользователь считается гостем
  if (!header) {
    return next();
  }

  if (!header.startsWith('Bearer ')) {
    return next(new AppError(401, 'Недействительный токен'));
  }

  const token = header.slice(7).trim();

  if (!token) {
    return next(new AppError(401, 'Недействительный токен'));
  }

  try {
    req.user = getUserFromToken(token);
    next();
  } catch (error) {
    next(new AppError(401, 'Недействительный или просроченный токен'));
  }
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'Требуется авторизация'));
    }

    if (req.user.role !== role) {
      return next(new AppError(403, 'Недостаточно прав'));
    }

    next();
  };
}

module.exports = {
  authenticate,
  optionalAuth,
  requireRole,
};
