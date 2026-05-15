const fs = require('fs').promises;
const path = require('path');

class ChatwootIntegration {
  static getConfigPath() {
    return path.join(__dirname, '../data/chatwoot-config.json');
  }

  static async getConfig() {
    try {
      return JSON.parse(await fs.readFile(ChatwootIntegration.getConfigPath(), 'utf8'));
    } catch (e) { return null; }
  }

  static async saveConfig(config) {
    await fs.writeFile(ChatwootIntegration.getConfigPath(), JSON.stringify(config, null, 2));
    return config;
  }

  static async testConnection(config) {
    try {
      const url = config.url.replace(/\/$/, '');
      const resp = await fetch(`${url}/api/v1/accounts/${config.accountId}`, {
        headers: { 'api_access_token': config.apiToken, 'Content-Type': 'application/json' }
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      return { success: true, account: data };
    } catch (e) { return { success: false, error: e.message }; }
  }

  static async getLabels(config) {
    try {
      const url = config.url.replace(/\/$/, '');
      const resp = await fetch(`${url}/api/v1/accounts/${config.accountId}/labels`, {
        headers: { 'api_access_token': config.apiToken, 'Content-Type': 'application/json' }
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      return { success: true, labels: data.payload || data };
    } catch (e) { return { success: false, error: e.message }; }
  }

  static async getContactDetails(config, contactId) {
    try {
      const url = config.url.replace(/\/$/, '');
      const resp = await fetch(
        `${url}/api/v1/accounts/${config.accountId}/contacts/${contactId}`,
        { headers: { 'api_access_token': config.apiToken, 'Content-Type': 'application/json' } }
      );
      if (!resp.ok) return null;
      const data = await resp.json();
      const contact = data.payload || data;
      const customAttrs = contact.custom_attributes || {};
      return {
        nombre: contact.name || '',
        telefono: contact.phone_number || '',
        deuda: customAttrs.deuda || customAttrs.Deuda || '',
        motivo: customAttrs.motivo || customAttrs.Motivo || '',
        customAttributes: customAttrs
      };
    } catch (e) { return null; }
  }

  static async getContactsByLabel(config, label) {
    try {
      const url = config.url.replace(/\/$/, '');
      // Get conversations with this label
      const resp = await fetch(
        `${url}/api/v1/accounts/${config.accountId}/conversations?labels[]=${encodeURIComponent(label)}&status=all`,
        { headers: { 'api_access_token': config.apiToken, 'Content-Type': 'application/json' } }
      );
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      const conversations = data.data?.payload || data.payload || data.data || [];
      
      const contacts = [];
      const seen = new Set();
      
      // Extract unique contacts from conversations
      for (const conv of conversations) {
        const contact = conv.meta?.sender || conv.contact || {};
        const phone = contact.phone_number || contact.phone || '';
        if (!phone || seen.has(phone)) continue;
        seen.add(phone);
        
        // Basic info from conversation
        const basicInfo = {
          nombre: contact.name || contact.display_name || '',
          telefono: phone,
          deuda: '',
          motivo: '',
          contactoId: contact.id,
          conversacionId: conv.id,
          source: 'chatwoot'
        };
        
        // Try to get full contact details with custom attributes
        if (contact.id) {
          const details = await ChatwootIntegration.getContactDetails(config, contact.id);
          if (details) {
            basicInfo.nombre = details.nombre || basicInfo.nombre;
            basicInfo.deuda = details.deuda || '';
            basicInfo.motivo = details.motivo || '';
            basicInfo.customAttributes = details.customAttributes;
          }
        }
        
        contacts.push(basicInfo);
      }
      
      return { success: true, contacts, total: contacts.length };
    } catch (e) { return { success: false, error: e.message }; }
  }

  // Merge contacts with CSV data by phone number
  static mergeWithCsv(contacts, csvData) {
    const csvByPhone = {};
    csvData.forEach(function(row) {
      const phone = (row.telefono || row.numero || row.phone || '').replace(/\D/g, '');
      if (phone) csvByPhone[phone] = row;
    });
    
    return contacts.map(function(contact) {
      const phoneClean = contact.telefono.replace(/\D/g, '');
      const csvMatch = csvByPhone[phoneClean];
      if (!csvMatch) return contact;
      
      return {
        ...contact,
        nombre: contact.nombre || csvMatch.nombre || csvMatch.name || '',
        deuda: contact.deuda || csvMatch.deuda || csvMatch.monto || csvMatch.debt || '',
        motivo: contact.motivo || csvMatch.motivo || csvMatch.reason || ''
      };
    });
  }
}

module.exports = ChatwootIntegration;
