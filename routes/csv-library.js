const express = require('express');
const { authLimiter } = require('../middleware/rateLimiter');
const router = express.Router();
const multer = require('multer');
const { authenticateToken } = require('../middleware/auth');
const CsvLibrary = require('../models/CsvLibrary');

router.use(authenticateToken);
router.use(authLimiter); // Rate limit para rutas autenticadas
const upload = multer({ dest: 'uploads/' });

// List CSVs by type
router.get('/:type/list', async (req, res) => {
  try {
    const type = req.params.type; // 'campaign' or 'reminder'
    if (type !== 'campaign' && type !== 'reminder') {
      return res.status(400).json({ success: false, error: 'Tipo invalido' });
    }
    const lib = new CsvLibrary({}, type);
    const meta = await lib.getMetaList();
    res.json({ success: true, csvs: meta });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// Get CSV data
router.get('/:type/data/:id', async (req, res) => {
  try {
    const { type, id } = req.params;
    const lib = new CsvLibrary({}, type);
    const data = await lib.getData(id);
    if (!data) return res.status(404).json({ success: false, error: 'CSV no encontrado' });
    res.json({ success: true, data });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// Upload CSV
router.post('/:type/upload', upload.single('csvFile'), async (req, res) => {
  try {
    const type = req.params.type;
    if (type !== 'campaign' && type !== 'reminder') {
      return res.status(400).json({ success: false, error: 'Tipo invalido' });
    }
    if (!req.file) return res.status(400).json({ success: false, error: 'No se subió archivo' });

    const lib = new CsvLibrary({}, type);
    const result = await lib.upload(
      req.file.path,
      req.file.originalname || 'archivo.csv',
      req.session.user ? req.session.user.username : ''
    );

    // Clean up temp file
    try { await require('fs').promises.unlink(req.file.path); } catch(e) {}

    res.json({ success: true, csv: {
      id: result.id,
      nombre: result.nombre,
      totalRows: result.totalRows,
      preview: result.preview
    }});
  } catch (e) {
    res.status(400).json({ success: false, error: e.message });
  }
});

// Delete CSV
router.delete('/:type/:id', async (req, res) => {
  try {
    const { type, id } = req.params;
    const lib = new CsvLibrary({}, type);
    await lib.delete(id);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// Download template
router.get('/:type/template', (req, res) => {
  const type = req.params.type;
  const filename = type === 'reminder' ? 'plantilla_recordatorios.csv' : 'plantilla_campanas.csv';
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send('\uFEFF' + CsvLibrary.getTemplate(type));
});

module.exports = router;
