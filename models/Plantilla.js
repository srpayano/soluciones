class Plantilla {
  constructor(data) {
    this.id = data.id || Date.now().toString();
    this.nombre = data.nombre || '';
    this.tipo = data.tipo || 'ambos';
    this.empresaId = data.empresaId || '';
    this.empresaName = data.empresaName || '';
    this.cliente = data.cliente || 'general';
    this.asunto = data.asunto || '';
    this.mensaje = data.mensaje || '';
    this.variables = data.variables || ['nombre', 'telefono', 'deuda', 'motivo'];
    this.createdBy = data.createdBy || '';
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = data.updatedAt || null;
  }

  static _DB() {
    return require('../config/database/index-full').Plantilla;
  }

  async save() {
    const DB = Plantilla._DB();
    await DB.upsert({
      id: this.id, nombre: this.nombre, tipo: this.tipo,
      empresaId: this.empresaId, empresaName: this.empresaName,
      cliente: this.cliente, asunto: this.asunto,
      mensaje: this.mensaje, variables: this.variables,
      createdBy: this.createdBy
    });
    return this;
  }

  static async findAll() {
    const DB = Plantilla._DB();
    const rows = await DB.findAll({ order: [['created_at', 'DESC']] });
    return rows.map(r => new Plantilla(r.toJSON()));
  }

  static async findByEmpresa(empresaId) {
    const all = await Plantilla.findAll();
    return all.filter(p => !p.empresaId || p.empresaId === empresaId);
  }

  static async findByTipo(tipo) {
    const all = await Plantilla.findAll();
    return all.filter(p => p.tipo === tipo || p.tipo === 'ambos');
  }

  static async findByEmpresaAndTipo(empresaId, tipo) {
    const all = await Plantilla.findAll();
    return all.filter(p =>
      (!p.empresaId || p.empresaId === empresaId) &&
      (p.tipo === tipo || p.tipo === 'ambos')
    );
  }

  static async findById(id) {
    const DB = Plantilla._DB();
    const row = await DB.findByPk(id);
    return row ? new Plantilla(row.toJSON()) : null;
  }

  static async create(data) {
    const p = new Plantilla(data);
    return await p.save();
  }

  static async update(id, updates) {
    const p = await Plantilla.findById(id);
    if (!p) throw new Error('Plantilla no encontrada');
    Object.assign(p, updates, { id, updatedAt: new Date().toISOString() });
    return await p.save();
  }

  static async delete(id) {
    const DB = Plantilla._DB();
    await DB.destroy({ where: { id } });
    return true;
  }
}

module.exports = Plantilla;
