class Instancia {
  constructor(data) {
    this.id = data.id || Date.now().toString();
    this.empresaId = data.empresaId;
    this.nombre = data.nombre;
    this.evolutionApiUrl = data.evolutionApiUrl || '';
    this.evolutionApiKey = data.evolutionApiKey || '';
    this.evolutionInstance = data.evolutionInstance || '';
    this.phoneNumber = data.phoneNumber || '';
    this.activo = data.activo !== undefined ? data.activo : true;
    this.createdAt = data.createdAt || new Date().toISOString();
    this.antiBan = data.antiBan || {
      maxPerHour: 30,
      maxPerDay: 200,
      maxPerNumber: 3,
      minInterval: 45,
      maxInterval: 120
    };
    this.schedule = data.schedule || {
      enabled: true,
      weekdays: [1, 2, 3, 4, 5],
      startHour: 8,
      endHour: 20
    };
    this.stats = data.stats || {
      sentToday: 0,
      sentThisHour: 0,
      lastSentAt: null,
      totalSent: 0,
      totalFailed: 0,
      lastResetDate: null
    };
  }

  static _DB() {
    return require('../config/database/index-full').Instancia;
  }

  async save() {
    const DB = Instancia._DB();
    await DB.upsert({
      id: this.id,
      empresaId: this.empresaId,
      nombre: this.nombre,
      evolutionApiUrl: this.evolutionApiUrl,
      evolutionApiKey: this.evolutionApiKey,
      evolutionInstance: this.evolutionInstance,
      phoneNumber: this.phoneNumber,
      activo: this.activo,
      antiBan: this.antiBan,
      schedule: this.schedule,
      stats: this.stats
    });
    return this;
  }

  static async findAll() {
    const DB = Instancia._DB();
    const rows = await DB.findAll({ order: [['created_at', 'DESC']] });
    return rows.map(r => new Instancia(r.toJSON()));
  }

  static async findByEmpresa(empresaId) {
    const DB = Instancia._DB();
    const rows = await DB.findAll({ where: { empresaId }, order: [['created_at', 'DESC']] });
    return rows.map(r => new Instancia(r.toJSON()));
  }

  static async findActive() {
    const DB = Instancia._DB();
    const rows = await DB.findAll({ where: { activo: true }, order: [['created_at', 'DESC']] });
    return rows.map(r => new Instancia(r.toJSON()));
  }

  static async findById(id) {
    const DB = Instancia._DB();
    const row = await DB.findByPk(id);
    return row ? new Instancia(row.toJSON()) : null;
  }

  static async create(data) {
    const item = new Instancia(data);
    return await item.save();
  }

  static async update(id, updates) {
    const DB = Instancia._DB();
    await DB.update(updates, { where: { id } });
    const row = await DB.findByPk(id);
    return row ? new Instancia(row.toJSON()) : null;
  }

  static async delete(id) {
    const DB = Instancia._DB();
    await DB.destroy({ where: { id } });
    return true;
  }

  canSend() {
    const now = new Date();
    const hour = now.getHours();
    const today = now.toISOString().split('T')[0];
    if (this.stats.lastResetDate !== today) {
      this.stats.sentToday = 0;
      this.stats.sentThisHour = 0;
      this.stats.lastResetDate = today;
    }
    if (this.schedule.enabled) {
      if (!this.schedule.weekdays.includes(now.getDay())) return false;
      if (hour < this.schedule.startHour || hour >= this.schedule.endHour) return false;
    }
    if (this.stats.sentToday >= this.antiBan.maxPerDay) return false;
    if (this.stats.sentThisHour >= this.antiBan.maxPerHour) return false;
    if (this.stats.lastSentAt) {
      const elapsed = (now - new Date(this.stats.lastSentAt)) / 1000;
      if (elapsed < this.antiBan.minInterval) return false;
    }
    return true;
  }

  async recordSent() {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    if (this.stats.lastResetDate !== today) {
      this.stats.sentToday = 0;
      this.stats.sentThisHour = 0;
      this.stats.lastResetDate = today;
    }
    this.stats.sentToday++;
    this.stats.sentThisHour++;
    this.stats.totalSent++;
    this.stats.lastSentAt = now.toISOString();
    await this.save();
  }

  async recordFailed() {
    this.stats.totalFailed++;
    await this.save();
  }
}

module.exports = Instancia;
