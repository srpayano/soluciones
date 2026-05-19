const express = require('express');
const { authLimiter } = require('../middleware/rateLimiter');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const Plantilla = require('../models/Plantilla');
const Empresa = require('../models/Empresa');

router.use(authenticateToken);
router.use(authLimiter); // Rate limit para rutas autenticadas

// List view
router.get('/', async (req, res) => {
  try {
    const plantillas = await Plantilla.findAll();
    const empresas = await Empresa.findAll();
    res.render('plantillas', {
      user: req.session.user,
      empresaActual: req.session.empresaActual || { color: '#667eea' },
      plantillas, empresas
    });
  } catch (e) {
    res.status(500).send('Error cargando plantillas');
  }
});

// API: List all
router.get('/api/list', async (req, res) => {
  try {
    const plantillas = await Plantilla.findAll();
    res.json({ success: true, plantillas });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// API: List by empresa and tipo
router.get('/api/filter', async (req, res) => {
  try {
    const { empresaId, tipo } = req.query;
    let result;
    if (empresaId && tipo) {
      result = await Plantilla.findByEmpresaAndTipo(empresaId, tipo);
    } else if (empresaId) {
      result = await Plantilla.findByEmpresa(empresaId);
    } else if (tipo) {
      result = await Plantilla.findByTipo(tipo);
    } else {
      result = await Plantilla.findAll();
    }
    res.json({ success: true, plantillas: result });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// API: Get one
router.get('/api/:id', async (req, res) => {
  try {
    const p = await Plantilla.findById(req.params.id);
    if (!p) return res.status(404).json({ success: false, error: 'Plantilla no encontrada' });
    res.json({ success: true, plantilla: p });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// API: Create (admin/supervisor only)
router.post('/api/create', async (req, res) => {
  try {
    const user = req.session.user;
    if (!user || (user.role !== 'admin' && user.role !== 'supervisor')) {
      return res.status(403).json({ success: false, error: 'Solo administradores o supervisores pueden crear plantillas' });
    }
    const { nombre, tipo, empresaId, cliente, asunto, mensaje, variables } = req.body;
    if (!nombre || !mensaje) {
      return res.status(400).json({ success: false, error: 'Nombre y mensaje son requeridos' });
    }
    let empresaName = '';
    if (empresaId) {
      const emp = await Empresa.findById(empresaId);
      empresaName = emp ? emp.nombre : '';
    }
    const p = await Plantilla.create({
      nombre, tipo: tipo || 'ambos',
      empresaId: empresaId || '', empresaName,
      cliente: cliente || 'general',
      asunto: asunto || '',
      mensaje,
      variables: variables || ['nombre', 'telefono', 'deuda', 'motivo'],
      createdBy: user.username
    });
    res.json({ success: true, plantilla: p });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// API: Update (admin/supervisor only)
router.put('/api/:id', async (req, res) => {
  try {
    const user = req.session.user;
    if (!user || (user.role !== 'admin' && user.role !== 'supervisor')) {
      return res.status(403).json({ success: false, error: 'Solo administradores o supervisores pueden editar plantillas' });
    }
    const updates = { ...req.body };
    if (updates.empresaId) {
      const emp = await Empresa.findById(updates.empresaId);
      updates.empresaName = emp ? emp.nombre : '';
    }
    const p = await Plantilla.update(req.params.id, updates);
    res.json({ success: true, plantilla: p });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// API: Delete (admin/supervisor only)
router.delete('/api/:id', async (req, res) => {
  try {
    const user = req.session.user;
    if (!user || (user.role !== 'admin' && user.role !== 'supervisor')) {
      return res.status(403).json({ success: false, error: 'Solo administradores o supervisores pueden eliminar plantillas' });
    }
    await Plantilla.delete(req.params.id);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

module.exports = router;
