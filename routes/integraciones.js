const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

router.use(authenticateToken);

router.get('/', (req, res) => {
  res.render('integraciones', {
    user: req.session.user,
    empresaActual: req.session.empresaActual || { nombre: 'Panel Global', color: '#0ea5e9' }
  });
});

module.exports = router;
