const express = require('express');
const { authLimiter } = require('../middleware/rateLimiter');
const router = express.Router();
const xlsx = require('xlsx');
const { authenticateToken } = require('../middleware/auth');
const Campaign = require('../models/Campaign');
const AuditLog = require('../models/AuditLog');

router.use(authenticateToken);
router.use(authLimiter); // Rate limit para rutas autenticadas

// VISTA PRINCIPAL DE REPORTES
router.get('/', async (req, res) => {
  try {
    const campaigns = await Campaign.findAll();
    
    let totalDeudores = 0, totalLocalizados = 0, totalContactados = 0;
    const campaignsChartData = { labels: [], localizados: [], pendientes: [] };

    campaigns.forEach(c => {
      totalDeudores += c.totalRecords || 0;
      totalLocalizados += c.locatedRecords || 0;
      const stats = c.getStatistics ? c.getStatistics() : { contacted: 0 };
      totalContactados += stats.contacted || 0;

      if(campaignsChartData.labels.length < 5) {
          campaignsChartData.labels.push(c.name.substring(0, 15) + '...');
          campaignsChartData.localizados.push(c.locatedRecords);
          campaignsChartData.pendientes.push((c.totalRecords || 0) - (c.locatedRecords || 0));
      }
    });

    const kpis = {
      totalDeudores,
      totalLocalizados,
      tasaEfectividad: totalDeudores > 0 ? ((totalLocalizados / totalDeudores) * 100).toFixed(1) : 0,
      totalContactados
    };

    res.render('reports', {
      user: req.session.user,
      empresaActual: req.session.empresaActual || { nombre: 'Panel Global', color: '#ec4899', logo: '' },
      kpis,
      campaigns: campaigns,
      chartData: JSON.stringify(campaignsChartData)
    });
  } catch (error) {
    res.status(500).send('Error al generar los reportes.');
  }
});

// ENDPOINT: EXPORTAR REPORTE GLOBAL A EXCEL
router.get('/export-excel', async (req, res) => {
  try {
    const campaigns = await Campaign.findAll();
    const wb = xlsx.utils.book_new();

    // Hoja 1: Resumen de Campañas
    const resumenData = campaigns.map(c => ({
      'ID Campaña': c.id,
      'Nombre': c.name,
      'Empresa': c.empresa.toUpperCase(),
      'Estado': c.status.toUpperCase(),
      'Total Registros': c.totalRecords,
      'Localizados': c.locatedRecords,
      'Efectividad %': c.totalRecords > 0 ? ((c.locatedRecords / c.totalRecords) * 100).toFixed(2) + '%' : '0%',
      'Fecha Creación': new Date(c.uploadDate).toLocaleDateString()
    }));
    
    const wsResumen = xlsx.utils.json_to_sheet(resumenData);
    xlsx.utils.book_append_sheet(wb, wsResumen, 'Resumen General');

    // Registrar en Auditoría
    await AuditLog.log('EXPORT_EXCEL', req.user.username, { file: 'Reporte_Global_GILC.xlsx' });

    // Enviar archivo
    const buffer = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Disposition', 'attachment; filename="Reporte_Global_GILC.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);

  } catch (error) {
    res.status(500).send('Error generando Excel');
  }
});

// VISTA: REPORTE EJECUTIVO (LISTO PARA IMPRIMIR PDF)
router.get('/print', async (req, res) => {
  try {
    const campaigns = await Campaign.findAll();
    let totalD = 0, totalL = 0;
    campaigns.forEach(c => { totalD += c.totalRecords; totalL += c.locatedRecords; });

    res.render('report-print', {
      user: req.session.user,
      empresaActual: req.session.empresaActual || { nombre: 'GILC Enterprise', color: '#1e293b' },
      fecha: new Date().toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
      stats: { total: totalD, localizados: totalL, conversion: totalD > 0 ? ((totalL/totalD)*100).toFixed(1) : 0 },
      campaigns: campaigns
    });
  } catch (error) {
    res.status(500).send('Error');
  }
});


router.get('/template', function(req, res) {
    var csv = 'nombre,cedula,telefono,deuda,estado,agente,fecha_contacto\n';
    csv += 'Juan Perez,12345678,0999999999,500.00,localizado,admin,2026-04-29\n';
    csv += 'Maria Lopez,87654321,0988888888,1200.00,pendiente,agente1,\n';
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="plantilla_reportes.csv"');
    res.send(csv);
});

module.exports = router;
