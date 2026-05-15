const fs = require('fs').promises;
const path = require('path');
const csv = require('csv-parser');
const { createReadStream } = require('fs');

class CsvLibrary {
  constructor(data, type) {
    this.type = type || 'campaign'; // 'campaign' or 'reminder'
    this.id = data.id || Date.now().toString();
    this.nombre = data.nombre || '';
    this.originalName = data.originalName || '';
    this.uploadedBy = data.uploadedBy || '';
    this.createdAt = data.createdAt || new Date().toISOString();
    this.totalRows = data.totalRows || 0;
    this.variables = data.variables || ['nombre', 'telefono', 'deuda', 'motivo'];
    this.preview = data.preview || [];
    this.data = data.data || [];
  }

  static MAX_CSVS = 10;
  static MAX_ROWS = 100;

  getDir() {
    return path.join(__dirname, '../data/csvs', this.type);
  }

  getMetaFile() {
    return path.join(__dirname, '../data/csvs', `${this.type}-meta.json`);
  }

  getDataFile(id) {
    return path.join(__dirname, '../data/csvs', this.type, `${id}.json`);
  }

  async ensureDir() {
    try { await fs.mkdir(this.getDir(), { recursive: true }); } catch(e) {}
  }

  // Parse CSV file
  static async parseCSV(filePath) {
    return new Promise((resolve, reject) => {
      const rows = [];
      createReadStream(filePath)
        .pipe(csv())
        .on('data', (row) => {
          const clean = {};
          Object.keys(row).forEach(k => {
            clean[k.trim().toLowerCase()] = (row[k] || '').trim();
          });
          if (clean.telefono || clean.numero || clean.phone) rows.push(clean);
        })
        .on('end', () => resolve(rows))
        .on('error', reject);
    });
  }

  // Normalize row to standard format
  static normalizeRow(row) {
    return {
      nombre: row.nombre || row.name || '',
      telefono: row.telefono || row.numero || row.phone || row.celular || '',
      deuda: row.deuda || row.monto || row.amount || row.saldo || '0',
      motivo: row.motivo || row.razon || row.concepto || row.estado_deuda || ''
    };
  }

  // Upload and save a new CSV
  async upload(filePath, originalName, uploadedBy) {
    await this.ensureDir();

    const rawRows = await CsvLibrary.parseCSV(filePath);
    if (rawRows.length === 0) throw new Error('CSV vacío o sin columna de teléfono');
    if (rawRows.length > CsvLibrary.MAX_ROWS) {
      throw new Error(`CSV excede el límite de ${CsvLibrary.MAX_ROWS} números (tiene ${rawRows.length})`);
    }

    const rows = rawRows.map(r => CsvLibrary.normalizeRow(r));
    const preview = rows.slice(0, 5);

    this.nombre = originalName.replace('.csv', '');
    this.originalName = originalName;
    this.uploadedBy = uploadedBy;
    this.totalRows = rows.length;
    this.preview = preview;
    this.data = rows;

    // Save data file
    await fs.writeFile(this.getDataFile(this.id), JSON.stringify(rows, null, 2));

    // Save to meta list
    let meta = await this.getMetaList();
    meta.unshift({
      id: this.id,
      nombre: this.nombre,
      originalName: this.originalName,
      uploadedBy: this.uploadedBy,
      createdAt: this.createdAt,
      totalRows: this.totalRows,
      variables: this.variables,
      preview: this.preview
    });

    // Keep only last 10
    if (meta.length > CsvLibrary.MAX_CSVS) {
      const toRemove = meta.slice(CsvLibrary.MAX_CSVS);
      for (const m of toRemove) {
        try { await fs.unlink(this.getDataFile(m.id)); } catch(e) {}
      }
      meta = meta.slice(0, CsvLibrary.MAX_CSVS);
    }

    await fs.writeFile(this.getMetaFile(), JSON.stringify(meta, null, 2));
    return this;
  }

  // Get meta list
  async getMetaList() {
    try {
      return JSON.parse(await fs.readFile(this.getMetaFile(), 'utf8'));
    } catch(e) {
      return [];
    }
  }

  // Get full data for a CSV
  async getData(id) {
    try {
      return JSON.parse(await fs.readFile(this.getDataFile(id), 'utf8'));
    } catch(e) {
      return null;
    }
  }

  // Delete a CSV
  async delete(id) {
    try { await fs.unlink(this.getDataFile(id)); } catch(e) {}
    let meta = await this.getMetaList();
    meta = meta.filter(m => m.id !== id);
    await fs.writeFile(this.getMetaFile(), JSON.stringify(meta, null, 2));
    return true;
  }

  // Download CSV template
  static getTemplate(type) {
    const header = 'nombre,telefono,deuda,motivo\n';
    if (type === 'reminder') {
      return header +
        'Juan Pérez,+593999999999,500.00,Recordatorio de pago\n' +
        'Maria López,+593888888888,1200.00,Vencimiento de cuota\n' +
        'Carlos Ruiz,+593777777777,350.00,Pago atrasado';
    }
    return header +
      'Juan Pérez,+593999999999,1500.50,Deuda vigente\n' +
      'Maria López,+593888888888,2200.00,Castigada\n' +
      'Carlos Ruiz,+593777777777,350.00,Mora de 30 días';
  }
}

module.exports = CsvLibrary;
