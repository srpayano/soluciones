const express = require('express');
const { authLimiter } = require('../middleware/rateLimiter');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const Empresa = require('../models/Empresa');
const Instancia = require('../models/Instancia');

router.use(authenticateToken);
router.use(authLimiter); // Rate limit para rutas autenticadas

// ========== EMPRESAS ==========

router.get('/', async (req, res) => {
  try {
    const empresas = await Empresa.findAll();
    res.render('empresas', { user: req.session.user, empresas, session: req.session });
  } catch (error) {
    res.status(500).render('error', { error: error.message });
  }
});

router.get('/api/list', async (req, res) => {
  try {
    const empresas = await Empresa.findActive();
    res.json({ success: true, empresas });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/api/create', async (req, res) => {
  try {
    const { nombre, color } = req.body;
    if (!nombre) return res.status(400).json({ success: false, error: 'Nombre es requerido' });
    const empresa = await Empresa.create({ nombre, color: color || '#667eea' });
    res.json({ success: true, empresa });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.put('/api/:id', async (req, res) => {
  try {
    const empresa = await Empresa.update(req.params.id, req.body);
    res.json({ success: true, empresa });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.delete('/api/:id', async (req, res) => {
  try {
    // Also delete all instancias of this empresa
    const instancias = await Instancia.findByEmpresa(req.params.id);
    for (const inst of instancias) {
      await Instancia.delete(inst.id);
    }
    await Empresa.delete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ========== INSTANCIAS ==========

router.get('/api/instancias/:empresaId', async (req, res) => {
  try {
    const instancias = await Instancia.findByEmpresa(req.params.empresaId);
    res.json({ success: true, instancias });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/api/instancias/create', async (req, res) => {
  try {
    const { empresaId, nombre, phoneNumber, evolutionApiUrl, evolutionApiKey, evolutionInstance, antiBan } = req.body;
    if (!empresaId || !nombre) return res.status(400).json({ success: false, error: 'Empresa y nombre son requeridos' });
    const instancia = await Instancia.create({ empresaId, nombre, phoneNumber, evolutionApiUrl, evolutionApiKey, evolutionInstance, antiBan });
    res.json({ success: true, instancia });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.put('/api/instancias/:id', async (req, res) => {
  try {
    const instancia = await Instancia.update(req.params.id, req.body);
    res.json({ success: true, instancia });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.delete('/api/instancias/:id', async (req, res) => {
  try {
    await Instancia.delete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Select empresa for session
router.post('/seleccionar', async (req, res) => {
  try {
    const { empresaId } = req.body;
    const empresa = await Empresa.findById(empresaId);
    if (!empresa) return res.status(404).json({ error: 'Empresa no encontrada' });
    req.session.empresaActual = empresa;
    res.json({ success: true, empresa });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
