// models/SystemConfig.js - SQLite only
class SystemConfig {
  static _DB() {
    const { sequelize } = require('../config/database/index-full');
    if (!SystemConfig._model) {
      const DT = require('sequelize').DataTypes;
      SystemConfig._model = sequelize.define('system_config', {
        id: { type: DT.STRING, primaryKey: true, defaultValue: 'main' },
        botEnabled: { type: DT.BOOLEAN, defaultValue: true },
        globalBot: { type: DT.JSON, defaultValue: { enabled: true, greeting: 'Hola, ¿en qué puedo ayudarle?', fallbackMessage: 'Un agente le atenderá pronto.' } },
        campaigns: { type: DT.JSON, defaultValue: { localization: { enabled: true }, reminders: { enabled: true } } },
        antiBan: { type: DT.JSON, defaultValue: { enabled: true, limits: { maxMessagesPerHour: 40, maxMessagesPerDay: 200, maxMessagesPerNumber: 3, minIntervalSeconds: 45, maxIntervalSeconds: 120 } } },
        security: { type: DT.JSON, defaultValue: { rateLimitLogin: { windowMs: 900000, max: 10 }, rateLimitApi: { windowMs: 60000, max: 200 }, rateLimitPublic: { windowMs: 60000, max: 100 }, rateLimitAuth: { windowMs: 60000, max: 300 } } },
        templates: { type: DT.JSON, defaultValue: {} },
        updatedAt: { type: DT.DATE }
      }, { tableName: 'system_configs', timestamps: false });
    }
    return SystemConfig._model;
  }

  static async load() {
    try {
      const DB = SystemConfig._DB();
      let row = await DB.findByPk('main');
      if (!row) {
        // Create default config
        row = await DB.create({ id: 'main' });
      }
      const data = row.toJSON();
      return new SystemConfig(data);
    } catch (e) {
      console.error('Error SystemConfig:', e.message);
      return new SystemConfig({
        botEnabled: true,
        globalBot: { enabled: true },
        campaigns: {},
        antiBan: { enabled: false },
        security: { rateLimitLogin: { windowMs: 900000, max: 10 }, rateLimitApi: { windowMs: 60000, max: 200 }, rateLimitPublic: { windowMs: 60000, max: 100 }, rateLimitAuth: { windowMs: 60000, max: 300 } }
      });
    }
  }

  constructor(data) { Object.assign(this, data); }

  async save() {
    this.updatedAt = new Date().toISOString();
    const DB = SystemConfig._DB();
    await DB.upsert({
      id: 'main',
      botEnabled: this.botEnabled,
      globalBot: this.globalBot,
      campaigns: this.campaigns,
      antiBan: this.antiBan,
      security: this.security,
      templates: this.templates,
      updatedAt: this.updatedAt
    });
    return this;
  }

  toggleBot(enabled) { this.botEnabled = typeof enabled === 'boolean' ? enabled : !this.botEnabled; return this.save(); }
  toggleGlobalBot(enabled) { if (!this.globalBot) this.globalBot = {}; this.globalBot.enabled = typeof enabled === 'boolean' ? enabled : !this.globalBot.enabled; return this.save(); }
  toggleCampaign(type, enabled) { if (this.campaigns && this.campaigns[type]) { this.campaigns[type].enabled = typeof enabled === 'boolean' ? enabled : !this.campaigns[type].enabled; } return this.save(); }
  updateTemplates(t) { this.templates = Object.assign({}, this.templates || {}, t); return this.save(); }

  isWithinWorkingHours() {
    if (!this.globalBot || !this.globalBot.workingHours) return true;
    var wh = this.globalBot.workingHours;
    var now = new Date();
    var utcH = now.getUTCHours();
    var utcM = now.getUTCMinutes();
    var offsets = { 'America/Guayaquil': -5 };
    var offset = offsets[wh.timezone] || 0;
    var localH = (utcH + offset + 24) % 24;
    var localM = utcM;
    var day = now.getUTCDay();
    if (wh.days && wh.days.indexOf(day) < 0) return false;
    var parts = (wh.start || '08:00').split(':');
    var startMin = parseInt(parts[0]) * 60 + parseInt(parts[1] || '0');
    parts = (wh.end || '18:00').split(':');
    var endMin = parseInt(parts[0]) * 60 + parseInt(parts[1] || '0');
    var nowMin = localH * 60 + localM;
    return nowMin >= startMin && nowMin <= endMin;
  }
}

module.exports = SystemConfig;
