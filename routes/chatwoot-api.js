const express = require('express');
const { authLimiter } = require('../middleware/rateLimiter');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const ChatwootIntegration = require('../models/ChatwootIntegration');

router.use(authenticateToken);
router.use(authLimiter); // Rate limit para rutas autenticadas

// Get config
router.get('/config', async (req, res) => {
  try {
    const config = await ChatwootIntegration.getConfig();
    res.json({ success: true, config: config || {} });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// Save config
router.post('/config', async (req, res) => {
  try {
    const { url, apiToken, accountId } = req.body;
    if (!url || !apiToken || !accountId) {
      return res.status(400).json({ success: false, error: 'URL, API Token y Account ID son requeridos' });
    }
    const config = await ChatwootIntegration.saveConfig({ url, apiToken, accountId });
    res.json({ success: true, config });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// Test connection
router.post('/test', async (req, res) => {
  try {
    const config = req.body.url ? req.body : await ChatwootIntegration.getConfig();
    if (!config || !config.url) {
      return res.status(400).json({ success: false, error: 'Chatwoot no configurado' });
    }
    const result = await ChatwootIntegration.testConnection(config);
    res.json(result);
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// Get labels (from local cache)
router.get('/labels', async (req, res) => {
  try {
    const ChatwootSync = require('../models/ChatwootSync');
    const info = await ChatwootSync.getSyncInfo();
    // If no cached labels, try to fetch from Chatwoot directly
    if (info.labels.length === 0) {
      const config = await ChatwootIntegration.getConfig();
      if (config && config.url) {
        const result = await ChatwootIntegration.getLabels(config);
        if (result.success) {
          await ChatwootSync.saveLabels(result.labels || []);
          return res.json({ success: true, labels: result.labels || [], syncedAt: null });
        }
      }
    }
    res.json({ success: true, labels: info.labels, syncedAt: info.syncedAt });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// Sync labels manually
router.post('/sync', async (req, res) => {
  try {
    const ChatwootSync = require('../models/ChatwootSync');
    const data = await ChatwootSync.sync();
    res.json({ success: true, labels: data.labels, syncedAt: data.syncedAt });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// Get sync info
router.get('/sync-info', async (req, res) => {
  try {
    const ChatwootSync = require('../models/ChatwootSync');
    const info = await ChatwootSync.getSyncInfo();
    res.json({ success: true, ...info });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// Get contacts by label (with custom attributes from Chatwoot)
router.get('/contacts/:label', async (req, res) => {
  try {
    const config = await ChatwootIntegration.getConfig();
    if (!config || !config.url) {
      return res.status(400).json({ success: false, error: 'Chatwoot no configurado' });
    }
    const result = await ChatwootIntegration.getContactsByLabel(config, req.params.label);
    res.json(result);
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// Merge Chatwoot contacts with CSV data
router.post('/merge-contacts', async (req, res) => {
  try {
    const { label, csvId, csvType } = req.body;
    const config = await ChatwootIntegration.getConfig();
    if (!config || !config.url) {
      return res.status(400).json({ success: false, error: 'Chatwoot no configurado' });
    }
    
    // Get contacts from Chatwoot
    const chatwootResult = await ChatwootIntegration.getContactsByLabel(config, label);
    if (!chatwootResult.success) {
      return res.json(chatwootResult);
    }
    
    let contacts = chatwootResult.contacts;
    
    // If CSV provided, merge data
    if (csvId) {
      const CsvLibrary = require('../models/CsvLibrary');
      const csv = await CsvLibrary.getById(csvId, csvType || 'campaign');
      if (csv && csv.data && csv.data.length > 0) {
        contacts = ChatwootIntegration.mergeWithCsv(contacts, csv.data);
      }
    }
    
    // Count missing data
    const missing = contacts.filter(c => !c.nombre || !c.deuda || !c.motivo);
    
    res.json({ 
      success: true, 
      contacts, 
      total: contacts.length,
      complete: contacts.length - missing.length,
      missing: missing.length
    });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

module.exports = router;
