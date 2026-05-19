try { require('dotenv').config(); } catch(e){}
const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const path = require('path');
const axios = require('axios');
const http = require('http');
const { Server } = require('socket.io');

const SystemConfig = require('./models/SystemConfig');
const Campaign = require('./models/Campaign');
const User = require('./models/User');
const Empresa = require('./models/Empresa');
const { securityHeaders, sanitizeInput } = require('./middleware/security');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cors = require('cors');

// Database - SQLite always available
const { testConnection, syncDatabase } = require('./config/database/index-full');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

// Security middleware
app.set('trust proxy', 'loopback'); // Solo confiar en proxies específicos (usar 'loopback' para desarrollo, ajustar para producción)
app.use(helmet({ contentSecurityPolicy: false }));
app.use(securityHeaders);
app.use(sanitizeInput);
app.use(cors({ origin: process.env.CORS_ORIGIN || '*', credentials: true }));
// Rate limits específicos por tipo de ruta
const { loginLimiter, apiLimiter, publicLimiter, authLimiter } = require('./middleware/rateLimiter');

// Rate limit global más permisivo para rutas públicas
app.use(publicLimiter);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Session
app.use(session({
  secret: process.env.SESSION_SECRET || 'ws-crm-change-me-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000, httpOnly: true, sameSite: 'lax' }
}));

// Try Redis for sessions (non-blocking)
try {
  const { initRedis } = require('./config/redis');
  initRedis().then(r => { if (r && r.store) console.log('✅ Redis conectado'); }).catch(() => {});
} catch(e) {}

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.set('io', io);

// WebSocket
io.on('connection', (socket) => {
  console.log(`[WS] Cliente conectado: ${socket.id}`);
  socket.on('disconnect', () => console.log(`[WS] Cliente desconconectado: ${socket.id}`));
});

// Routes
console.log('📋 Registrando rutas...');
try { app.use('/', require('./routes/auth')); } catch(e) { console.error('auth route error:', e.message); }
try { app.use('/dashboard', require('./routes/dashboard')); } catch(e) {}
try { app.use('/api/users', require('./routes/api-users')); app.use('/api', require('./routes/api')); } catch(e) {}
try { app.use('/dashboard/campanas', require('./routes/campanas')); } catch(e) {}
try { app.use('/dashboard/empresas', require('./routes/empresas')); } catch(e) {}
try { app.use('/dashboard/csv', require('./routes/csv-library')); } catch(e) {}
try { app.use('/dashboard/recordatorios', require('./routes/recordatorios')); } catch(e) {}
try { app.use('/dashboard/plantillas', require('./routes/plantillas')); } catch(e) {}
try { app.use('/dashboard/integraciones', require('./routes/integraciones')); } catch(e) {}
try { app.use('/dashboard/chatwoot', require('./routes/chatwoot-api')); } catch(e) {}
try { app.use('/dashboard/reports', require('./routes/reports')); } catch(e) {}
try { app.use('/dashboard/audit', require('./routes/audit')); } catch(e) {}

app.get('/', (req, res) => {
  if (req.session && req.session.user) return res.redirect('/dashboard');
  res.redirect('/login');
});

app.get('/health', (req, res) => res.json({ status: 'ok', version: '5.0.0', db: 'sqlite' }));

app.use((req, res) => {
  res.status(404).send('<div style="font-family:sans-serif;text-align:center;margin-top:10vh;color:#1e293b;"><h1 style="font-size:80px;margin:0;color:#ef4444;">404</h1><h2>Pagina no encontrada</h2><a href="/login" style="padding:10px 20px;background:#3b82f6;color:#fff;text-decoration:none;border-radius:5px;">Ir al Panel</a></div>');
});

// Init
async function init() {
  try {
    // Initialize SQLite
    const connected = await testConnection();
    if (connected) {
      await syncDatabase(false);
      // Sync dynamic models (AuditLog, SystemConfig) that aren't in index-full
      const AuditLog = require('./models/AuditLog');
      const SysConfig = require('./models/SystemConfig');
      await AuditLog._DB().sync();
      await SysConfig._DB().sync();
      console.log('✅ SQLite listo');
    } else {
      console.error('❌ SQLite no disponible - esto no debería pasar');
      process.exit(1);
    }

    // Migrate JSON data if exists
    const { migrateJsonToSqlite } = require('./utils/migrateJsonToSqlite');
    await migrateJsonToSqlite();

    // Initialize admin
    await User.initializeAdmin();
    await SystemConfig.load();
    console.log('✅ Sistema inicializado');
  } catch (error) {
    console.error('❌ Error inicializando:', error.message);
  }
}

// ============================================
// CAMPAIGN SCHEDULER - envía por Evolution API
// ============================================
let campaignScheduler = null;
let schedulerRunning = false;

async function sendCampaignMessage(campaign, contact, instancia) {
  try {
    let message = campaign.template;
    Object.keys(contact).forEach(key => {
      message = message.replace(new RegExp(`{${key}}`, 'g'), contact[key] || '');
    });

    let phone = String(contact.telefono).replace(/[^0-9]/g, '');

    const evoUrl = instancia.evolutionApiUrl;
    const evoKey = instancia.evolutionApiKey;
    const evoInstance = instancia.evolutionInstance;

    if (!evoUrl || !evoKey || !evoInstance) {
      throw new Error('Instancia de Evolution API no configurada');
    }

    const endpoints = [
      `${evoUrl}/api/${evoInstance}/message/sendText`,
      `${evoUrl}/message/sendText/${evoInstance}`,
      `${evoUrl}/${evoInstance}/message/sendText`
    ];

    let sent = false;
    let lastError = null;

    for (const endpoint of endpoints) {
      try {
        const response = await axios.post(endpoint,
          { number: phone, text: message },
          { headers: { apikey: evoKey, 'Content-Type': 'application/json' }, timeout: 10000 }
        );
        if (response.status === 200 || response.status === 201) {
          sent = true;
          break;
        }
      } catch (e) {
        lastError = e;
        continue;
      }
    }

    if (sent) {
      contact.status = 'sent';
      contact.sentAt = new Date().toISOString();
      campaign.stats.sent++;
      campaign.stats.pending--;
      console.log(`✅ Enviado a ${phone} via ${evoInstance}`);
    } else {
      throw new Error(lastError ? lastError.message : 'Todos los endpoints fallaron');
    }

  } catch (error) {
    console.error(`❌ Error enviando a ${contact.telefono}:`, error.message);
    contact.status = 'failed';
    contact.error = error.message;
    campaign.stats.failed++;
    campaign.stats.pending--;
  }

  await campaign.save();
}

function startCampaignScheduler() {
  if (campaignScheduler) {
    clearInterval(campaignScheduler);
    campaignScheduler = null;
  }

  campaignScheduler = setInterval(async () => {
    try {
      const campaigns = await Campaign.listAll();

      for (const campaignSummary of campaigns) {
        if (campaignSummary.status !== 'active') continue;

        const campaign = await Campaign.findById(campaignSummary.id);
        if (!campaign || !campaign.isInSchedule || !campaign.isInSchedule()) continue;

        const contact = campaign.getNextPendingContact ? campaign.getNextPendingContact() : null;
        if (!contact) {
          console.log(`✅ Campaña ${campaign.name} completada`);
          if (campaign.setStatus) await campaign.setStatus('completed');
          continue;
        }

        const empresa = await Empresa.findById(campaign.empresaId);
        if (!empresa) continue;

        const Instancia = require('./models/Instancia');
        const instancia = await Instancia.findById(campaign.instanciaId);
        if (!instancia) continue;

        const antiBanService = require('./src/services/antiBanService');
        const canSend = antiBanService.canSend ? antiBanService.canSend(instancia.id) : true;
        if (!canSend) {
          console.log(`⏸️ Anti-ban: instancia ${instancia.evolutionInstance} pausada`);
          continue;
        }

        await sendCampaignMessage(campaign, contact, instancia);
      }

    } catch (error) {
      console.error('❌ Error en scheduler:', error.message);
    }
  }, 120000);

  schedulerRunning = true;
  console.log('✅ Scheduler de campañas iniciado (intervalo: 2 min)');
}

function stopCampaignScheduler() {
  if (campaignScheduler) { clearInterval(campaignScheduler); campaignScheduler = null; }
  schedulerRunning = false;
  console.log('🛑 Scheduler detenido');
}

// Reminder scheduler
let reminderScheduler = null;

function startReminderScheduler() {
  if (reminderScheduler) { clearInterval(reminderScheduler); reminderScheduler = null; }

  reminderScheduler = setInterval(async () => {
    try {
      const Recordatorio = require('./models/Recordatorio');
      const Instancia = require('./models/Instancia');
      const pending = await Recordatorio.findPending();

      for (const rec of pending) {
        try {
          const instancia = await Instancia.findById(rec.instanciaId);
          if (!instancia) {
            await Recordatorio.markFailed(rec.id, 'Instancia no encontrada');
            continue;
          }

          let mensaje = rec.mensaje
            .replace(/{nombre}/g, rec.nombre || 'Cliente')
            .replace(/{telefono}/g, rec.telefono || '')
            .replace(/{empresa}/g, rec.empresaName || '');

          const phone = rec.telefono.replace(/[^\d]/g, '');
          const apiUrl = instancia.evolutionApiUrl;
          const apiKey = instancia.evolutionApiKey;
          const instance = instancia.evolutionInstance;

          const response = await axios.post(
            `${apiUrl}/message/sendText/${instance}`,
            { number: phone, text: mensaje },
            { headers: { apikey: apiKey, 'Content-Type': 'application/json' }, timeout: 15000 }
          );

          await Recordatorio.markSent(rec.id);
          console.log(`✅ Recordatorio enviado a ${rec.telefono}`);
          await new Promise(r => setTimeout(r, 3000));
        } catch (err) {
          await Recordatorio.markFailed(rec.id, err.message);
          console.error(`❌ Recordatorio fallido ${rec.id}:`, err.message);
        }
      }
    } catch (error) {
      console.error('❌ Error en reminder scheduler:', error.message);
    }
  }, 60000);

  console.log('✅ Scheduler de recordatorios iniciado (intervalo: 1 min)');
}

// Start server
server.listen(PORT, async () => {
  console.log('='.repeat(50));
  console.log('🤖 WS-CRM - WhatsApp Campaign CRM');
  console.log('🌐 Puerto:', PORT);
  console.log('💾 DB: SQLite');
  console.log('='.repeat(50));
  await init();
  startCampaignScheduler();
  startReminderScheduler();
  startChatwootSync();
});

// Auto-sync Chatwoot labels every 2 hours
let chatwootSyncInterval = null;
function startChatwootSync() {
  syncChatwootLabels();
  chatwootSyncInterval = setInterval(syncChatwootLabels, 2 * 60 * 60 * 1000);
  console.log('🔄 Chatwoot label sync: cada 2 horas');
}

async function syncChatwootLabels() {
  try {
    const ChatwootSync = require('./models/ChatwootSync');
    const ChatwootIntegration = require('./models/ChatwootIntegration');
    const config = await ChatwootIntegration.getConfig();
    if (!config || !config.url) return;
    const data = await ChatwootSync.sync();
    console.log('✅ Chatwoot labels synced:', data.labels.length, 'labels');
  } catch (e) {
    console.warn('⚠️ Chatwoot sync error:', e.message);
  }
}

module.exports = { app, restartScheduler: startCampaignScheduler, stopScheduler: stopCampaignScheduler };
