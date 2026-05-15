// middleware/auth.js
'use strict';
var jwt = require('jsonwebtoken');
var JWT_SECRET = process.env.JWT_SECRET || 'ws-crm-jwt-change-me-in-production';

function authenticateToken(req, res, next) {
    // 1. Check session first
    if (req.session && req.session.user) {
        req.user = req.session.user;
        return next();
    }
    // 2. Check session token
    if (req.session && req.session.token) {
        try {
            var decoded = jwt.verify(req.session.token, JWT_SECRET);
            req.user = decoded;
            req.session.user = decoded;
            return next();
        } catch (e) {
            // Token expired, clear session
            req.session.token = null;
        }
    }
    // 3. Check Bearer header
    var authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
        try {
            var decoded2 = jwt.verify(authHeader.substring(7), JWT_SECRET);
            req.user = decoded2;
            return next();
        } catch (e) {}
    }
    // 4. Not authenticated
    if (req.path.startsWith('/api/')) {
        return res.status(401).json({ error: 'No autenticado' });
    }
    return res.redirect('/login');
}

function requireRole() {
    var roles = Array.prototype.slice.call(arguments);
    return function(req, res, next) {
        if (!req.user) {
            if (req.path.startsWith('/api/')) return res.status(401).json({ error: 'No autenticado' });
            return res.redirect('/login');
        }
        if (roles.length > 0 && roles.indexOf(req.user.role) < 0) {
            if (req.path.startsWith('/api/')) return res.status(403).json({ error: 'Sin permisos' });
            return res.status(403).send('Sin permisos');
        }
        next();
    };
}

function generateToken(user) {
    return jwt.sign(
        { id: user.id, username: user.username, role: user.role, email: user.email },
        JWT_SECRET,
        { expiresIn: '24h' }
    );
}

module.exports = { authenticateToken: authenticateToken, requireRole: requireRole, generateToken: generateToken };
