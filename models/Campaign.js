// models/Campaign.js
const fs = require('fs').promises;
const path = require('path');

class Campaign {
  constructor(data = {}) {
    this.id = data.id || Date.now().toString();
    this.empresaId = data.empresaId || null;
    this.instanciaId = data.instanciaId || null;
    this.empresaName = data.empresaName || '';
    this.instanciaName = data.instanciaName || '';
    this.name = data.name || 'Sin nombre';
    this.contacts = data.contacts || [];
    this.template = data.template || '';
    this.status = data.status || 'draft';
    this.schedule = data.schedule || {
      enabled: true,
      weekdays: {
        monday: { enabled: true, start: '08:00', end: '17:00' },
        tuesday: { enabled: true, start: '08:00', end: '17:00' },
        wednesday: { enabled: true, start: '08:00', end: '17:00' },
        thursday: { enabled: true, start: '08:00', end: '17:00' },
        friday: { enabled: true, start: '08:00', end: '17:00' },
        saturday: { enabled: true, start: '09:00', end: '13:00' },
        sunday: { enabled: false, start: '00:00', end: '00:00' }
      }
    };
    this.stats = data.stats || {
      sent: 0,
      delivered: 0,
      failed: 0,
      pending: this.contacts.length
    };
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = data.updatedAt || new Date().toISOString();
  }

  static _DB() {
    return require('../config/database/index-full').Campaign;
  }

  static getCampaignsDir() {
    return path.join(__dirname, '../campaigns');
  }

  static async ensureCampaignsDir() {
    const campaignsDir = Campaign.getCampaignsDir();
    try { await fs.mkdir(campaignsDir, { recursive: true }); } catch (e) {}
  }

  static async loadFromFile(campaignId) {
    const campaignsDir = Campaign.getCampaignsDir();
    const filePath = path.join(campaignsDir, campaignId + '.json');
    const rawData = await fs.readFile(filePath, 'utf8');
    if (!rawData || rawData.trim() === '') throw new Error('Archivo de campaña vacío');
    const data = JSON.parse(rawData);
    if (!data.id || !Array.isArray(data.contacts)) throw new Error('Estructura de campaña inválida');
    return new Campaign(data);
  }

  static async loadFromCSV(filePath, campaignName, template) {
    const csvData = await fs.readFile(filePath, 'utf8');
    const lines = csvData.split('\n').filter(line => line.trim());
    if (lines.length < 2) throw new Error('CSV vacío o sin datos');

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const contacts = [];
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      const contact = { status: 'pending' };
      headers.forEach((header, index) => { contact[header] = values[index] || ''; });
      if (contact.telefono || contact.phone || contact.numero) {
        contact.telefono = contact.telefono || contact.phone || contact.numero;
        contacts.push(contact);
      }
    }

    const campaign = new Campaign({ name: campaignName, contacts, template, status: 'draft' });
    await campaign.save();
    return campaign;
  }

  async save() {
    this.updatedAt = new Date().toISOString();
    const DB = Campaign._DB();
    await DB.upsert({
      id: this.id,
      name: this.name,
      contacts: this.contacts,
      template: this.template,
      status: this.status,
      empresaId: this.empresaId,
      instanciaId: this.instanciaId,
      empresaName: this.empresaName,
      instanciaName: this.instanciaName,
      schedule: this.schedule,
      stats: this.stats
    });
    // Also save to file for backup
    await this._saveToFile();
    return true;
  }

  async _saveToFile() {
    try {
      const campaignsDir = Campaign.getCampaignsDir();
      await fs.mkdir(campaignsDir, { recursive: true });
      const filePath = path.join(campaignsDir, this.id + '.json');
      try {
        await fs.access(filePath);
        const backupPath = path.join(campaignsDir, this.id + '.backup.json');
        await fs.copyFile(filePath, backupPath);
      } catch (e) {}
      await fs.writeFile(filePath, JSON.stringify(this, null, 2), 'utf8');
    } catch (error) {
      console.error('Error guardando campaña a archivo:', error);
    }
  }

  static async listAll() {
    const DB = Campaign._DB();
    const rows = await DB.findAll({ order: [['created_at', 'DESC']] });
    return rows.map(r => {
      const d = r.toJSON();
      return {
        id: d.id, name: d.name, status: d.status,
        contactCount: (d.contacts || []).length,
        stats: d.stats, createdAt: d.createdAt,
        empresaId: d.empresaId, instanciaId: d.instanciaId,
        empresaName: d.empresaName, instanciaName: d.instanciaName
      };
    });
  }

  static async findById(id) {
    const DB = Campaign._DB();
    const row = await DB.findByPk(id);
    return row ? new Campaign(row.toJSON()) : null;
  }

  static async findAll() {
    return await Campaign.listAll();
  }

  isInSchedule() {
    if (!this.schedule.enabled) return true;
    const now = new Date();
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const currentDay = dayNames[now.getDay()];
    const dayConfig = this.schedule.weekdays[currentDay];
    if (!dayConfig || !dayConfig.enabled) return false;

    const currentTime = now.getHours() * 60 + now.getMinutes();
    const parts1 = dayConfig.start.split(':');
    const parts2 = dayConfig.end.split(':');
    const startTime = parseInt(parts1[0]) * 60 + parseInt(parts1[1]);
    const endTime = parseInt(parts2[0]) * 60 + parseInt(parts2[1]);
    return currentTime >= startTime && currentTime <= endTime;
  }

  async setStatus(newStatus) {
    const validStatuses = ['draft', 'active', 'paused', 'completed', 'cancelled'];
    if (!validStatuses.includes(newStatus)) throw new Error('Estado inválido: ' + newStatus);
    this.status = newStatus;
    await this.save();
    return true;
  }

  getNextPendingContact() {
    if (this.status !== 'active') return null;
    if (!this.isInSchedule()) return null;
    return this.contacts.find(c => c.status === 'pending');
  }

  async exportToCSV() {
    const headers = Object.keys(this.contacts[0] || {});
    const csvLines = [headers.join(',')];
    this.contacts.forEach(contact => {
      const values = headers.map(h => contact[h] || '');
      csvLines.push(values.join(','));
    });
    return csvLines.join('\n');
  }
}

module.exports = Campaign;
