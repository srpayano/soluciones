class Recordatorio {
  constructor(data) {
    this.id = data.id || Date.now().toString();
    this.titulo = data.titulo || '';
    this.mensaje = data.mensaje || '';
    this.empresaId = data.empresaId || '';
    this.empresaName = data.empresaName || '';
    this.instanciaId = data.instanciaId || '';
    this.instanciaName = data.instanciaName || '';
    this.telefono = data.telefono || '';
    this.nombre = data.nombre || '';
    this.variables = data.variables || {};
    this.fechaEnvio = data.fechaEnvio || null;
    this.status = data.status || 'pending';
    this.createdBy = data.createdBy || '';
    this.createdAt = data.createdAt || new Date().toISOString();
    this.sentAt = data.sentAt || null;
    this.error = data.error || null;
  }

  static _DB() {
    return require('../config/database/index-full').Recordatorio;
  }

  async save() {
    const DB = Recordatorio._DB();
    await DB.upsert({
      id: this.id, titulo: this.titulo, mensaje: this.mensaje,
      empresaId: this.empresaId, empresaName: this.empresaName,
      instanciaId: this.instanciaId, instanciaName: this.instanciaName,
      telefono: this.telefono, nombre: this.nombre,
      variables: this.variables, fechaEnvio: this.fechaEnvio,
      status: this.status, createdBy: this.createdBy,
      sentAt: this.sentAt, error: this.error
    });
    return this;
  }

  static async findAll() {
    const DB = Recordatorio._DB();
    const rows = await DB.findAll({ order: [['created_at', 'DESC']] });
    return rows.map(r => new Recordatorio(r.toJSON()));
  }

  static async findPending() {
    const DB = Recordatorio._DB();
    const rows = await DB.findAll({
      where: { status: 'pending' },
      order: [['created_at', 'DESC']]
    });
    const now = new Date();
    return rows.map(r => new Recordatorio(r.toJSON()))
      .filter(r => r.fechaEnvio && new Date(r.fechaEnvio) <= now);
  }

  static async findByEmpresa(empresaId) {
    const DB = Recordatorio._DB();
    const rows = await DB.findAll({ where: { empresaId }, order: [['created_at', 'DESC']] });
    return rows.map(r => new Recordatorio(r.toJSON()));
  }

  static async findById(id) {
    const DB = Recordatorio._DB();
    const row = await DB.findByPk(id);
    return row ? new Recordatorio(row.toJSON()) : null;
  }

  static async create(data) {
    const rec = new Recordatorio(data);
    return await rec.save();
  }

  static async update(id, updates) {
    const rec = await Recordatorio.findById(id);
    if (!rec) throw new Error('Recordatorio no encontrado');
    Object.assign(rec, updates, { id });
    return await rec.save();
  }

  static async delete(id) {
    const DB = Recordatorio._DB();
    await DB.destroy({ where: { id } });
    return true;
  }

  static async markSent(id) {
    return await Recordatorio.update(id, { status: 'sent', sentAt: new Date().toISOString() });
  }

  static async markFailed(id, error) {
    return await Recordatorio.update(id, { status: 'failed', error: error });
  }
}

module.exports = Recordatorio;
