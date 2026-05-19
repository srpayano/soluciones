const express = require('express');
const { authLimiter } = require('../middleware/rateLimiter');
const router = express.Router();
const multer = require('multer');
const { authenticateToken } = require('../middleware/auth');
const Campaign = require('../models/Campaign');
const AuditLog = require('../models/AuditLog');
const Empresa = require('../models/Empresa');
const Instancia = require('../models/Instancia');

router.use(authenticateToken);
router.use(authLimiter); // Rate limit para rutas autenticadas

// Configuración Multer
const upload = multer({ dest: 'uploads/' });

// PLANTILLA CSV
router.get('/download-template', (req, res) => {
  const template = 'cedula,nombre,telefono,deuda,estado_deuda\n1234567890,Juan Pérez,+593987654321,1500.50,vigente';
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="Plantilla_Campaña_GILC.csv"');
  res.send('\uFEFF' + template);
});

// LISTADO DE CAMPAÑAS
router.get('/', async (req, res) => {
  try {
    const campaigns = await Campaign.findAll();
    const empresas = await Empresa.findAll();
    const instancias = await Instancia.findAll();
    res.render('campanas', {
      user: req.session.user,
      empresaActual: req.session.empresaActual || { color: '#3b82f6' },
      campaigns: campaigns,
      empresas: empresas,
      instancias: instancias,
      session: req.session
    });
  } catch (e) {
    res.status(500).send('Error cargando campañas');
  }
});

// SUBIR CSV
router.post('/upload', upload.single('csvFile'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).send('No se recibió archivo');
    const { campaignName, empresaId, instanciaId } = req.body;
    
    // Get empresa and instancia names
    const Empresa = require('../models/Empresa');
    const Instancia = require('../models/Instancia');
    const empresa = await Empresa.findById(empresaId);
    const instancia = await Instancia.findById(instanciaId);

    const campaign = await Campaign.loadFromCSV(req.file.path, campaignName, req.body.template || 'Hola {nombre}, le contactamos de nuestra empresa.');
    campaign.empresaId = empresaId;
    campaign.instanciaId = instanciaId;
    campaign.empresaName = empresa ? empresa.nombre : '';
    campaign.instanciaName = instancia ? instancia.nombre : '';
    await campaign.save();

    res.redirect('/dashboard/campanas');
  } catch (error) {
    console.error('Upload Error:', error);
    res.status(500).send('Error al procesar el archivo: ' + error.message);
  }
});

// DETALLE DE CAMPAÑA
router.get('/:id', async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.id);
    if (!campaign) return res.status(404).send('Campaña no encontrada');

    res.render('campanas-detail', {
      user: req.session.user,
      empresaActual: req.session.empresaActual,
      campaign: campaign,
      stats: campaign.getStatistics()
    });
  } catch (e) {
    res.status(500).send('Error cargando campaña');
  }
});

// CONTROL DE CAMPAÑA
router.get('/:id/control', async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.id);
    if (!campaign) return res.status(404).send('Campaña no encontrada');
    res.render('campanas-control', { user: req.session.user, empresaActual: req.session.empresaActual, campaign });
  } catch (e) {
    res.status(500).send('Error');
  }
});

// PAUSAR / ACTIVAR
router.post('/:id/toggle-status', async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.id);
    campaign.status = campaign.status === 'active' ? 'paused' : 'active';
    await campaign.save();
    res.redirect(`/dashboard/campanas/${campaign.id}/control`);
  } catch (e) { res.status(500).send('Error'); }
});

// EXPORTACIONES
router.get('/:id/export', async (req, res) => { /* ... */ });
router.get('/:id/export-not-located', async (req, res) => { /* ... */ });
router.get('/:id/export-all', async (req, res) => { /* ... */ });


// Ruta para descargar plantilla CSV
router.get('/template', function(req, res) {
  var csv = 'nombre,cedula,telefono,deuda,estado_deuda,assigned_agent\n';
  csv += 'Juan Perez,12345678,0999999999,500.00,pendiente,admin\n';
  csv += 'Maria Lopez,87654321,0988888888,1200.00,castigado,agente1\n';
  csv += 'Carlos Ruiz,11223344,0977777777,350.00,pendiente,agente2\n';
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="plantilla_localizacion.csv"');
  res.send(csv);
});

module.exports = router;
