// Report Generator - Enterprise Reports
const createCsvWriter = require('csv-writer').createObjectCsvWriter;
const fs = require('fs').promises;
const path = require('path');

class ReportGenerator {
  constructor() {
    this.exportsDir = path.join(__dirname, '../exports');
  }

  async ensureDir() {
    await fs.mkdir(this.exportsDir, { recursive: true });
  }

  // Generar reporte de campañas en CSV
  async generateCampaignReport(campaigns, filename = null) {
    await this.ensureDir();
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const finalFilename = filename || 'reporte-campanas-' + timestamp + '.csv';
    const filePath = path.join(this.exportsDir, finalFilename);

    const csvWriter = createCsvWriter({
      path: filePath,
      header: [
        { id: 'name', title: 'CAMPANA' },
        { id: 'status', title: 'ESTADO' },
        { id: 'totalRecords', title: 'TOTAL_REGISTROS' },
        { id: 'locatedRecords', title: 'LOCALIZADOS' },
        { id: 'progress', title: 'PROGRESO_%' },
        { id: 'uploadDate', title: 'FECHA_CARGA' },
        { id: 'empresa', title: 'EMPRESA' }
      ]
    });

    const records = campaigns.map(c => ({
      name: c.name,
      status: c.status,
      totalRecords: c.totalRecords,
      locatedRecords: c.locatedRecords,
      progress: c.totalRecords > 0 ? ((c.locatedRecords / c.totalRecords) * 100).toFixed(2) : 0,
      uploadDate: new Date(c.uploadDate).toLocaleDateString('es-DO'),
      empresa: c.empresa || 'N/A'
    }));

    await csvWriter.writeRecords(records);
    
    return {
      filename: finalFilename,
      filePath,
      count: records.length
    };
  }

  // Generar reporte de localizados
  async generateLocatedReport(campaigns, filename = null) {
    await this.ensureDir();
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const finalFilename = filename || 'reporte-localizados-' + timestamp + '.csv';
    const filePath = path.join(this.exportsDir, finalFilename);

    const csvWriter = createCsvWriter({
      path: filePath,
      header: [
        { id: 'campana', title: 'CAMPANA' },
        { id: 'cedula', title: 'CEDULA' },
        { id: 'nombre', title: 'NOMBRE' },
        { id: 'telefono', title: 'TELEFONO' },
        { id: 'deuda', title: 'DEUDA' },
        { id: 'estadoDeuda', title: 'ESTADO_DEUDA' },
        { id: 'relationship', title: 'RELACION' },
        { id: 'descuentoOfrecido', title: 'DESCUENTO' },
        { id: 'lastContact', title: 'ULTIMO_CONTACTO' }
      ]
    });

    const records = [];
    campaigns.forEach(c => {
      const located = c.records.filter(r => r.status === 'located');
      located.forEach(r => {
        records.push({
          campana: c.name,
          cedula: r.cedula || r.id,
          nombre: r.nombre,
          telefono: r.telefono,
          deuda: r.deuda,
          estadoDeuda: r.estadoDeuda || 'normal',
          relationship: r.relationship || r.relationshipLabel || '',
          descuentoOfrecido: r.descuentoOfrecido || 0,
          lastContact: r.lastContact ? new Date(r.lastContact).toLocaleString('es-DO') : 'N/A'
        });
      });
    });

    await csvWriter.writeRecords(records);
    
    return {
      filename: finalFilename,
      filePath,
      count: records.length
    };
  }

  // Generar reporte de auditoría
  async generateAuditReport(logs, filename = null) {
    await this.ensureDir();
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const finalFilename = filename || 'audit-log-' + timestamp + '.csv';
    const filePath = path.join(this.exportsDir, finalFilename);

    const csvWriter = createCsvWriter({
      path: filePath,
      header: [
        { id: 'timestamp', title: 'FECHA_HORA' },
        { id: 'username', title: 'USUARIO' },
        { id: 'action', title: 'ACCION' },
        { id: 'module', title: 'MODULO' },
        { id: 'description', title: 'DESCRIPCION' },
        { id: 'ipAddress', title: 'IP' }
      ]
    });

    const records = logs.map(l => ({
      timestamp: new Date(l.timestamp).toLocaleString('es-DO'),
      username: l.username,
      action: l.action,
      module: l.module,
      description: l.description,
      ipAddress: l.ipAddress
    }));

    await csvWriter.writeRecords(records);
    
    return {
      filename: finalFilename,
      filePath,
      count: records.length
    };
  }
}

module.exports = new ReportGenerator();
