const express = require('express');
const { apiLimiter } = require('../middleware/rateLimiter');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const SystemConfig = require('../models/SystemConfig');
const AuditLog = require('../models/AuditLog');

router.use(authenticateToken);
router.use(apiLimiter); // Rate limit para API
var requireRole = require('../middleware/auth').requireRole;
var antiBanService = require('../src/services/antiBanService');
var globalBotService = require('../src/services/globalBotService');

router.get('/config', async (req, res) => {
  try {
    const config = await SystemConfig.load();
    res.json({ config });
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener configuración' });
  }
});

router.post('/config/toggle-bot', async (req, res) => {
  try {
    const { enabled } = req.body;
    const config = await SystemConfig.load();
    await config.toggleBot(enabled);
    await AuditLog.log(enabled ? 'BOT_ENABLED' : 'BOT_DISABLED', ((req.user && ((req.user && req.user.username) || (req.session && req.session.user && req.session.user.username) || 'system')) || (req.session && req.session.user && req.session.user.username) || 'system'), { source: 'Dashboard API' });
    res.json({ success: true, botEnabled: config.botEnabled });
  } catch (error) {
    res.status(500).json({ error: 'Error al cambiar estado' });
  }
});

router.post('/config/templates', async (req, res) => {
  try {
    const { templates } = req.body;
    const config = await SystemConfig.load();
    await config.updateTemplates(templates);
    await AuditLog.log('TEMPLATES_UPDATED', ((req.user && ((req.user && req.user.username) || (req.session && req.session.user && req.session.user.username) || 'system')) || (req.session && req.session.user && req.session.user.username) || 'system'), Object.keys(templates));
    res.json({ success: true, message: 'Plantillas guardadas' });
  } catch (error) {
    res.status(500).json({ error: 'Error al actualizar plantillas' });
  }
});


// ============================================
// ENDPOINTS DE CAMPAÑAS
// ============================================
const Campaign = require('../models/Campaign');

router.get('/campaigns', async (req, res) => {
  try {
    const campaigns = await Campaign.listAll();
    res.json({ success: true, campaigns });
  } catch (error) {
    console.error('Error listando campañas:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/campaigns/:id', async (req, res) => {
  try {
    const campaign = await Campaign.loadFromFile(req.params.id);
    res.json({ success: true, campaign });
  } catch (error) {
    console.error('Error cargando campaña:', error);
    res.status(404).json({ success: false, error: error.message });
  }
});

router.post('/campaigns/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    
    if (!status) {
      return res.status(400).json({ success: false, error: 'Falta parámetro status' });
    }

    const campaign = await Campaign.loadFromFile(req.params.id);
    await campaign.setStatus(status);

    res.json({ 
      success: true, 
      message: `Campaña ${status === 'active' ? 'activada' : status === 'paused' ? 'pausada' : 'actualizada'}`,
      campaign: { id: campaign.id, status: campaign.status }
    });

  } catch (error) {
    console.error('Error cambiando estado:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/campaigns/:id/export', async (req, res) => {
  try {
    const campaign = await Campaign.loadFromFile(req.params.id);
    const csv = await campaign.exportToCSV();

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${campaign.name}.csv"`);
    res.send(csv);

  } catch (error) {
    console.error('Error exportando:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});


// ============================================
// ENDPOINT DE MÉTRICAS
// ============================================
const Metrics = require('../models/Metrics');

router.get('/metrics', async (req, res) => {
  try {
    const [stats, distribution, activities, successRates] = await Promise.all([
      Metrics.getDashboardStats(),
      Metrics.getCampaignStatusDistribution(),
      Metrics.getRecentActivity(),
      Metrics.getCampaignSuccessRates()
    ]);

    res.json({
      success: true,
      stats,
      distribution,
      activities,
      successRates
    });
  } catch (error) {
    console.error('Error obteniendo métricas:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});
// ============================================
router.get("/bot/status", requireRole("admin"), async function(req, res) {
  try {
    var config = await SystemConfig.load();
    var botMod = require("../bot");
    res.json({
      success: true,
      botEnabled: !!config.botEnabled,
      globalBotEnabled: !!(config.globalBot && config.globalBot.enabled),
      campaignsEnabled: {
        localization: !!(config.campaigns && config.campaigns.localization && config.campaigns.localization.enabled),
        reminders: !!(config.campaigns && config.campaigns.reminders && config.campaigns.reminders.enabled)
      },
      schedulerRunning: typeof botMod.isSchedulerRunning === "function" ? botMod.isSchedulerRunning() : false,
      antiBan: antiBanService.getMetrics(),
      globalBotStats: globalBotService.getStats()
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post("/bot/toggle-global", requireRole("admin"), async function(req, res) {
  try {
    var config = await SystemConfig.load();
    var enabled = req.body.enabled;
    await config.toggleGlobalBot(enabled);
    res.json({ success: true, globalBotEnabled: config.globalBot.enabled });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post("/bot/toggle-campaign/:type", requireRole("admin", "supervisor"), async function(req, res) {
  try {
    var type = req.params.type;
    if (["localization","reminders"].indexOf(type) < 0) return res.status(400).json({ success: false, error: "Tipo invalido" });
    var config = await SystemConfig.load();
    await config.toggleCampaign(type, req.body.enabled);
    res.json({ success: true, type: type, enabled: config.campaigns[type].enabled });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get("/anti-ban/metrics", requireRole("admin"), function(req, res) {
  res.json({ success: true, metrics: antiBanService.getMetrics() });
});

router.post("/anti-ban/unpause", requireRole("admin"), function(req, res) {
  antiBanService.unpause();
  res.json({ success: true, message: "Anti-ban reanudado" });
});

// ============================================
// GESTION DE USUARIOS
// ============================================
var bcrypt = require("bcryptjs");

router.get("/users", requireRole("admin","supervisor"), async function(req, res) {
  try {
    var users = await User.findAll();
    res.json({ success: true, users: users.map(function(u) {
      var json = typeof u.toJSON === "function" ? u.toJSON() : Object.assign({}, u);
      delete json.password_hash;
      return json;
    })});
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post("/users", requireRole("admin"), async function(req, res) {
  try {
    var username = req.body.username;
    var email = req.body.email;
    var password = req.body.password;
    var full_name = req.body.full_name;
    var role = req.body.role || "agent";
    var chatwoot_agent_id = req.body.chatwoot_agent_id;

    if (!username || !email || !password) {
      return res.status(400).json({ success: false, error: "Faltan campos: username, email, password" });
    }
    if (["admin","supervisor","agent"].indexOf(role) < 0) {
      return res.status(400).json({ success: false, error: "Rol invalido" });
    }

    var existing = await User.findOne({ where: { username: username } });
    if (existing) return res.status(400).json({ success: false, error: "Usuario ya existe" });

    var password_hash = await bcrypt.hash(password, 10);
    var newUser = await User.create({
      username: username, email: email, password_hash: password_hash,
      full_name: full_name || username, role: role, active: true,
      chatwoot_agent_id: chatwoot_agent_id || null
    });

    var userJson = typeof newUser.toJSON === "function" ? newUser.toJSON() : Object.assign({}, newUser);
    delete userJson.password_hash;
    res.json({ success: true, user: userJson, message: "Usuario creado" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.put("/users/:id/role", requireRole("admin"), async function(req, res) {
  try {
    var role = req.body.role;
    if (["admin","supervisor","agent"].indexOf(role) < 0) return res.status(400).json({ success: false, error: "Rol invalido" });
    var user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ success: false, error: "No encontrado" });
    user.role = role;
    await user.save();
    res.json({ success: true, message: "Rol actualizado" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.put("/users/:id/status", requireRole("admin"), async function(req, res) {
  try {
    var user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ success: false, error: "No encontrado" });
    user.active = !!req.body.active;
    await user.save();
    res.json({ success: true, message: user.active ? "Activado" : "Desactivado" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get("/roles", function(req, res) {
  res.json({ success: true, roles: { admin: "Administrador", supervisor: "Supervisor", agent: "Agente" } });
});

module.exports = router;



