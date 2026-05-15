const fs = require('fs').promises;
const path = require('path');

class ChatwootSync {
  static getLabelsPath() {
    return path.join(__dirname, '../data/chatwoot-labels.json');
  }

  static async getLabels() {
    try {
      return JSON.parse(await fs.readFile(ChatwootSync.getLabelsPath(), 'utf8'));
    } catch (e) { return []; }
  }

  static async saveLabels(labels) {
    const data = {
      labels: labels,
      syncedAt: new Date().toISOString()
    };
    await fs.writeFile(ChatwootSync.getLabelsPath(), JSON.stringify(data, null, 2));
    return data;
  }

  static async getSyncInfo() {
    try {
      const data = JSON.parse(await fs.readFile(ChatwootSync.getLabelsPath(), 'utf8'));
      return {
        labels: data.labels || [],
        syncedAt: data.syncedAt || null,
        total: (data.labels || []).length
      };
    } catch (e) {
      return { labels: [], syncedAt: null, total: 0 };
    }
  }

  static async sync() {
    const ChatwootIntegration = require('./ChatwootIntegration');
    const config = await ChatwootIntegration.getConfig();
    if (!config || !config.url) throw new Error('Chatwoot no configurado');
    const result = await ChatwootIntegration.getLabels(config);
    if (!result.success) throw new Error(result.error);
    const labels = result.labels || [];
    const data = await ChatwootSync.saveLabels(labels);
    return data;
  }
}

module.exports = ChatwootSync;
