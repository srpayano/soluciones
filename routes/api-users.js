const express = require('express');
const { apiLimiter } = require('../middleware/rateLimiter');
const router = express.Router();
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Acceso denegado' });
  }
  next();
}

router.get('/', requireAdmin, async (req, res) => {
  try {
    const users = await User.findAll();
    const safeUsers = users.map(u => ({
      id: u.id,
      username: u.username,
      email: u.email,
      role: u.role,
      active: u.active,
      chatwootAgentId: u.chatwootAgentId,
      empresaId: u.empresaId,
      instanciaIds: u.instanciaIds || [],
      createdAt: u.createdAt,
      lastLogin: u.lastLogin
    }));
    res.json({ success: true, users: safeUsers });
  } catch (error) {
    console.error('Error listando usuarios:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/:id', requireAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'Usuario no encontrado' });
    }
    const safeUser = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      active: user.active,
      chatwootAgentId: user.chatwootAgentId,
      createdAt: user.createdAt,
      lastLogin: user.lastLogin
    };
    res.json({ success: true, user: safeUser });
  } catch (error) {
    console.error('Error obteniendo usuario:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/', requireAdmin, async (req, res) => {
  try {
    const { username, email, password, role, chatwootAgentId, empresaId, instanciaIds } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ success: false, error: 'Faltan campos requeridos' });
    }
    const existing = await User.findByUsername(username);
    if (existing) {
      return res.status(409).json({ success: false, error: 'El username ya existe' });
    }
    const user = await User.create({
      username,
      email,
      password,
      role: role || 'agent',
      chatwootAgentId: chatwootAgentId || null,
      empresaId: empresaId || null,
      instanciaIds: instanciaIds || []
    });
    await AuditLog.log('USER_CREATED', req.session.user.username, {
      userId: user.id,
      username: user.username,
      role: user.role
    });
    res.json({
      success: true,
      message: 'Usuario creado correctamente',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Error creando usuario:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const { username, email, password, role, chatwootAgentId, active, empresaId, instanciaIds } = req.body;
    if (username) {
      const existing = await User.findByUsername(username);
      if (existing && existing.id !== req.params.id) {
        return res.status(409).json({ success: false, error: 'El username ya existe' });
      }
    }
    const updates = {};
    if (username) updates.username = username;
    if (email) updates.email = email;
    if (password) updates.password = password;
    if (role) updates.role = role;
    if (chatwootAgentId !== undefined) updates.chatwootAgentId = chatwootAgentId;
    if (active !== undefined) updates.active = active;
    if (empresaId !== undefined) updates.empresaId = empresaId;
    if (instanciaIds !== undefined) updates.instanciaIds = instanciaIds;
    const user = await User.update(req.params.id, updates);
    await AuditLog.log('USER_UPDATED', req.session.user.username, {
      userId: user.id,
      updatedFields: Object.keys(updates)
    });
    res.json({
      success: true,
      message: 'Usuario actualizado correctamente',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        active: user.active
      }
    });
  } catch (error) {
    console.error('Error actualizando usuario:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    if (req.params.id === req.session.user.id) {
      return res.status(400).json({ success: false, error: 'No puedes eliminarte a ti mismo' });
    }
    await User.delete(req.params.id, false);
    await AuditLog.log('USER_DELETED', req.session.user.username, { userId: req.params.id });
    res.json({ success: true, message: 'Usuario desactivado correctamente' });
  } catch (error) {
    console.error('Error eliminando usuario:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/:id/activate', requireAdmin, async (req, res) => {
  try {
    await User.activate(req.params.id);
    await AuditLog.log('USER_ACTIVATED', req.session.user.username, { userId: req.params.id });
    res.json({ success: true, message: 'Usuario reactivado correctamente' });
  } catch (error) {
    console.error('Error reactivando usuario:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.put('/:id/role', requireAdmin, async (req, res) => {
  try {
    const { role } = req.body;
    if (!['admin', 'supervisor', 'agent'].includes(role)) {
      return res.status(400).json({ success: false, error: 'Rol inválido' });
    }
    const user = await User.update(req.params.id, { role });
    res.json({ success: true, user: { id: user.id, username: user.username, role: user.role } });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.put('/:id/status', requireAdmin, async (req, res) => {
  try {
    const { active } = req.body;
    const user = await User.update(req.params.id, { active });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
