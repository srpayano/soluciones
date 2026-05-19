const express = require('express');
const { authLimiter } = require('../middleware/rateLimiter');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const Recordatorio = require('../models/Recordatorio');
const Empresa = require('../models/Empresa');
const Instancia = require('../models/Instancia');

router.use(authenticateToken);
router.use(authLimiter); // Rate limit para rutas autenticadas

// LIST
router.get('/', async (req, res) => {
  try {
    const recordatorios = await Recordatorio.findAll();
    const empresas = await Empresa.findAll();
    const instancias = await Instancia.findAll();
    res.render('recordatorios', {
      user: req.session.user,
      empresaActual: req.session.empresaActual || { color: '#f59e0b' },
      recordatorios, empresas, instancias
    });
  } catch (e) {
    res.status(500).send('Error cargando recordatorios');
  }
});

// API: List all
router.get('/api/list', async (req, res) => {
  try {
    const recordatorios = await Recordatorio.findAll();
    res.json({ success: true, recordatorios });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// API: Create
router.post('/api/create', async (req, res) => {
  try {
    const { titulo, mensaje, empresaId, instanciaId, telefono, nombre, variables, fechaEnvio } = req.body;
    if (!telefono || !fechaEnvio || !empresaId || !instanciaId) {
      return res.status(400).json({ success: false, error: 'Telefono, fecha, empresa e instancia son requeridos' });
    }
    const empresa = await Empresa.findById(empresaId);
    const instancia = await Instancia.findById(instanciaId);
    const rec = await Recordatorio.create({
      titulo: titulo || 'Recordatorio',
      mensaje: mensaje || '',
      empresaId, instanciaId,
      empresaName: empresa ? empresa.nombre : '',
      instanciaName: instancia ? instancia.nombre : '',
      telefono, nombre: nombre || '',
      variables: variables || {},
      fechaEnvio,
      status: 'pending',
      createdBy: req.session.user ? req.session.user.username : ''
    });
    res.json({ success: true, recordatorio: rec });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// API: Update
router.put('/api/:id', async (req, res) => {
  try {
    const rec = await Recordatorio.update(req.params.id, req.body);
    res.json({ success: true, recordatorio: rec });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// API: Delete
router.delete('/api/:id', async (req, res) => {
  try {
    await Recordatorio.delete(req.params.id);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// API: Cancel
router.post('/api/:id/cancel', async (req, res) => {
  try {
    const rec = await Recordatorio.update(req.params.id, { status: 'cancelled' });
    res.json({ success: true, recordatorio: rec });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// CSV template
router.get('/template-csv', (req, res) => {
  const csv = 'nombre,telefono,mensaje,fecha_envio\nJuan Perez,+593999999999,Le recordamos su saldo pendiente,2026-05-20T09:00:00\nMaria Lopez,+593888888888,Tiene un pago programado,2026-05-21T14:30:00';
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="plantilla_recordatorios.csv"');
  res.send(csv);
});

module.exports = router;
