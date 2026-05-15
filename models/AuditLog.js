// models/AuditLog.js - SQLite only
class AuditLog {
  static _DB() {
    // AuditLog uses its own simple table via sequelize
    const { sequelize } = require('../config/database/index-full');
    if (!AuditLog._model) {
      const DT = require('sequelize').DataTypes;
      AuditLog._model = sequelize.define('audit_log', {
        id: { type: DT.STRING, primaryKey: true },
        action: { type: DT.STRING, allowNull: false },
        username: { type: DT.STRING, allowNull: false },
        details: { type: DT.JSON, defaultValue: {} },
        timestamp: { type: DT.DATE, defaultValue: () => new Date() }
      }, { tableName: 'audit_logs', timestamps: false });
    }
    return AuditLog._model;
  }

  static async log(action, username, details = {}) {
    try {
      const DB = AuditLog._DB();
      const newLog = {
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        action: action,
        username: username,
        details: details
      };
      await DB.create(newLog);
      console.log(`[AUDIT] ${username} -> ${action}`);
      return newLog;
    } catch (error) {
      console.error('Audit Log Error:', error.message);
    }
  }

  static async getAll() {
    try {
      const DB = AuditLog._DB();
      const rows = await DB.findAll({ order: [['timestamp', 'DESC']], limit: 2000 });
      return rows.map(r => r.toJSON());
    } catch(e) { return []; }
  }
}

module.exports = AuditLog;
