const express = require('express');
const { authLimiter } = require('../middleware/rateLimiter');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const AuditLog = require('../models/AuditLog');

router.use(authenticateToken);
router.use(authLimiter); // Rate limit para rutas autenticadas

router.get('/', async (req, res) => {
  try {
    // Solo admins deberían ver esto, pero por ahora lo dejamos abierto a tu rol
    if(req.session.user.role !== 'admin') {
      return res.status(403).send('Acceso denegado: Solo Administradores.');
    }

    const logs = await AuditLog.getAll();
    res.render('audit', {
      user: req.session.user,
      empresaActual: req.session.empresaActual || { nombre: 'Panel Global', color: '#1e293b' },
      logs: logs
    });
  } catch (error) {
    res.status(500).send('Error cargando registros de auditoría');
  }
});

module.exports = router;
