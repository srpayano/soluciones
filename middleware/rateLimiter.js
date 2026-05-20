// middleware/rateLimiter.js
const rateLimit = require('express-rate-limit');
const SystemConfig = require('../models/SystemConfig');

// Función para obtener configuración del sistema
async function getRateLimitConfig() {
  try {
    const config = await SystemConfig.load();
    const security = config.security || {};
    
    // Asegurar que todas las configuraciones de rate limit existan
    return {
      rateLimitLogin: security.rateLimitLogin || { windowMs: 900000, max: 10 },
      rateLimitApi: security.rateLimitApi || { windowMs: 60000, max: 200 },
      rateLimitPublic: security.rateLimitPublic || { windowMs: 60000, max: 100 },
      rateLimitAuth: security.rateLimitAuth || { windowMs: 60000, max: 300 }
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
  try {
    const config = await getRateLimitConfig();
    const rateLimitConfig = config?.rateLimitLogin || { windowMs: 900000, max: 10 };
    return rateLimit({
      windowMs: rateLimitConfig.windowMs,
      max: rateLimitConfig.max,
      message: 'Demasiados intentos de login. Por favor intente más tarde.',
      standardHeaders: true,
      legacyHeaders: false,
      skipSuccessfulRequests: true // No contar intentos exitosos
    });
  } catch (error) {
    console.error('Error creating login limiter:', error);
    // Fallback to default rate limit
    return rateLimit({
      windowMs: 900000,
      max: 10,
      message: 'Demasiados intentos de login. Por favor intente más tarde.',
      standardHeaders: true,
      legacyHeaders: false,
      skipSuccessfulRequests: true
    });
  }
};

// Rate limit para API (moderado)
const createApiLimiter = async () => {
  try {
    const config = await getRateLimitConfig();
    const rateLimitConfig = config?.rateLimitApi || { windowMs: 60000, max: 200 };
    return rateLimit({
      windowMs: rateLimitConfig.windowMs,
      max: rateLimitConfig.max,
      message: 'Demasiadas solicitudes a la API. Por favor espere un momento.',
      standardHeaders: true,
      legacyHeaders: false,
      skip: (req) => {
        // No aplicar rate limit a rutas de health check o estáticas
        return req.path === '/health' || req.path.startsWith('/public/');
      }
    });
  } catch (error) {
    console.error('Error creating API limiter:', error);
    // Fallback to default rate limit
    return rateLimit({
      windowMs: 60000,
      max: 200,
      message: 'Demasiadas solicitudes a la API. Por favor espere un momento.',
      standardHeaders: true,
      legacyHeaders: false,
      skip: (req) => {
        return req.path === '/health' || req.path.startsWith('/public/');
      }
    });
  }
};

// Rate limit para rutas públicas (más permisivo)
const createPublicLimiter = async () => {
  try {
    const config = await getRateLimitConfig();
    const rateLimitConfig = config?.rateLimitPublic || { windowMs: 60000, max: 100 };
    return rateLimit({
      windowMs: rateLimitConfig.windowMs,
      max: rateLimitConfig.max,
      message: 'Demasiadas solicitudes. Por favor espere un momento.',
      standardHeaders: true,
      legacyHeaders: false
    });
  } catch (error) {
    console.error('Error creating public limiter:', error);
    // Fallback to default rate limit
    return rateLimit({
      windowMs: 60000,
      max: 100,
      message: 'Demasiadas solicitudes. Por favor espere un momento.',
      standardHeaders: true,
      legacyHeaders: false
    });
  }
};

// Rate limit para rutas autenticadas
const createAuthLimiter = async () => {
  try {
    const config = await getRateLimitConfig();
    const rateLimitConfig = config?.rateLimitAuth || { windowMs: 60000, max: 300 };
    return rateLimit({
      windowMs: rateLimitConfig.windowMs,
      max: rateLimitConfig.max,
      message: 'Demasiadas solicitudes. Por favor espere un momento.',
      standardHeaders: true,
      legacyHeaders: false
    });
  } catch (error) {
    console.error('Error creating auth limiter:', error);
    // Fallback to default rate limit
    return rateLimit({
      windowMs: 60000,
      max: 300,
      message: 'Demasiadas solicitudes. Por favor espere un momento.',
      standardHeaders: true,
      legacyHeaders: false
    });
  }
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