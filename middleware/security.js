// middleware/security.js
'use strict';

function securityHeaders(req, res, next) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.removeHeader('X-Powered-By');
    next();
}

function sanitizeInput(req, res, next) {
    if (req.body && typeof req.body === 'object') {
        for (var key in req.body) {
            if (typeof req.body[key] === 'string') {
                req.body[key] = req.body[key].replace(/<script[^>]*>.*?<\/script>/gi, '');
                req.body[key] = req.body[key].replace(/on\w+\s*=/gi, '');
            }
        }
    }
    next();
}

function auditLog(action) {
    return function(req, res, next) {
        var user = req.user ? req.user.username : 'anonymous';
        console.log('[AUDIT] ' + new Date().toISOString() + ' | ' + action + ' | ' + user + ' | ' + req.ip);
        next();
    };
}

module.exports = { securityHeaders: securityHeaders, sanitizeInput: sanitizeInput, auditLog: auditLog };
