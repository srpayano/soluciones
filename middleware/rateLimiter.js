// middleware/rateLimiter.js
const rateLimit = require('express-rate-limit');
const SystemConfig = require('../models/SystemConfig');

// Función para obtener configuración del sistema
async function getRateLimitConfig() {
  try {
    const config = await SystemConfig.load();
    return config.security || {
      rateLimitLogin: { windowMs: 900000, max: 10 },
      rateLimitApi: { windowMs: 60000, max: 200 },
      rateLimitPublic: { windowMs: 60000, max: 100 },
      rateLimitAuth: { windowMs: 60000, max: 300 }
    };
  } catch (error) {
    console.error('Error cargando configuración de rate limit:', error);
    // Valores por defecto
    return {
      rateLimitLogin: { windowMs: 900000, max: 10 },
      rateLimitApi: { windowMs: 60000, max: 200 },
      rateLimitPublic: { windowMs: 60000, max: 100 },
      rateLimitAuth: { windowMs: 60000, max: 300 }
    };
  }
}

// Rate limit para login (más restrictivo)
const createLoginLimiter = async () => {
  const config = await getRateLimitConfig();
  return rateLimit({
    windowMs: config.rateLimitLogin.windowMs,
    max: config.rateLimitLogin.max,
    message: 'Demasiados intentos de login. Por favor intente más tarde.',
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true // No contar intentos exitosos
  });
};

// Rate limit para API (moderado)
const createApiLimiter = async () => {
  const config = await getRateLimitConfig();
  return rateLimit({
    windowMs: config.rateLimitApi.windowMs,
    max: config.rateLimitApi.max,
    message: 'Demasiadas solicitudes a la API. Por favor espere un momento.',
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => {
      // No aplicar rate limit a rutas de health check o estáticas
      return req.path === '/health' || req.path.startsWith('/public/');
    }
  });
};

// Rate limit para rutas públicas (más permisivo)
const createPublicLimiter = async () => {
  const config = await getRateLimitConfig();
  return rateLimit({
    windowMs: config.rateLimitPublic.windowMs,
    max: config.rateLimitPublic.max,
    message: 'Demasiadas solicitudes. Por favor espere un momento.',
    standardHeaders: true,
    legacyHeaders: false
  });
};

// Rate limit para rutas autenticadas
const createAuthLimiter = async () => {
  const config = await getRateLimitConfig();
  return rateLimit({
    windowMs: config.rateLimitAuth.windowMs,
    max: config.rateLimitAuth.max,
    message: 'Demasiadas solicitudes. Por favor espere un momento.',
    standardHeaders: true,
    legacyHeaders: false
  });
};

// Middleware que crea los limiters dinámicamente
const loginLimiter = (req, res, next) => {
  createLoginLimiter().then(limiter => limiter(req, res, next)).catch(next);
};

const apiLimiter = (req, res, next) => {
  createApiLimiter().then(limiter => limiter(req, res, next)).catch(next);
};

const publicLimiter = (req, res, next) => {
  createPublicLimiter().then(limiter => limiter(req, res, next)).catch(next);
};

const authLimiter = (req, res, next) => {
  createAuthLimiter().then(limiter => limiter(req, res, next)).catch(next);
};

module.exports = {
  loginLimiter,
  apiLimiter,
  publicLimiter,
  authLimiter,
  createLoginLimiter,
  createApiLimiter,
  createPublicLimiter,
  createAuthLimiter
};