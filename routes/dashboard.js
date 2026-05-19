const express = require('express');
const { authLimiter } = require('../middleware/rateLimiter');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const Campaign = require('../models/Campaign');
const User = require('../models/User');
const Empresa = require('../models/Empresa');
const Instancia = require('../models/Instancia');
const SystemConfig = require('../models/SystemConfig');

router.use(authenticateToken);
router.use(authLimiter); // Rate limit para rutas autenticadas

router.get('/', async (req, res) => {
  try {
    const campaigns = await (typeof Campaign.listAll === 'function' ? Campaign.listAll() : Campaign.findAll());
    const users = await User.findAll();
    const empresas = await Empresa.findAll();
    const instancias = await Instancia.findAll();
    const config = await SystemConfig.load();
    
    const stats = {
      totalCampaigns: campaigns.length,
      activeCampaigns: campaigns.filter(c => c.status === 'active').length,
      totalUsers: users.length,
      totalEmpresas: empresas.length,
      totalInstancias: instancias.length,
      activeInstancias: instancias.filter(i => i.activo).length
    };
    
    const empresa = req.session.empresaActual || { id: 'default', nombre: 'WS-CRM', color: '#1e293b', logo: '' };

    res.render('dashboard', { 
      user: req.session.user, 
      empresaActual: empresa,
      campaigns: campaigns.slice(0, 5), 
      instancias: instancias,
      stats: stats,
      config: config
    });
  } catch (error) {
    console.error(error);
    res.status(500).send('Error en dashboard');
  }
});

router.get('/users', async (req, res) => {
  try {
    const users = await User.findAll();
    const empresa = req.session.empresaActual || { id: 'default', nombre: 'GILC Enterprise', color: '#1e293b', logo: '' };
    
    res.render('users', { 
      user: req.session.user, 
      users: users,
      empresaActual: empresa
    });
  } catch (error) {
    console.error(error);
    res.status(500).send('Error en usuarios');
  }
});

module.exports = router;

