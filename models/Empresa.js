class Empresa {
  constructor(data) {
    this.id = data.id || Date.now().toString();
    this.nombre = data.nombre;
    this.logo = data.logo || '/images/logos/default.png';
    this.color = data.color || '#667eea';
    this.activo = data.activo !== undefined ? data.activo : true;
    this.createdAt = data.createdAt || new Date().toISOString();
  }

  static _DB() {
    return require('../config/database/index-full').Empresa;
  }

  async save() {
    const DB = Empresa._DB();
    await DB.upsert({
      id: this.id,
      nombre: this.nombre,
      logo: this.logo,
      color: this.color,
      activo: this.activo
    });
    return this;
  }

  static async findAll() {
    const DB = Empresa._DB();
    const rows = await DB.findAll({ order: [['created_at', 'DESC']] });
    return rows.map(r => new Empresa(r.toJSON()));
  }

  static async findActive() {
    const DB = Empresa._DB();
    const rows = await DB.findAll({ where: { activo: true }, order: [['created_at', 'DESC']] });
    return rows.map(r => new Empresa(r.toJSON()));
  }

  static async findById(id) {
    const DB = Empresa._DB();
    const row = await DB.findByPk(id);
    return row ? new Empresa(row.toJSON()) : null;
  }

  static async create(data) {
    const empresa = new Empresa(data);
    return await empresa.save();
  }

  static async update(id, updates) {
    const DB = Empresa._DB();
    await DB.update(updates, { where: { id } });
    const row = await DB.findByPk(id);
    return row ? new Empresa(row.toJSON()) : null;
  }

  static async delete(id) {
    const DB = Empresa._DB();
    await DB.destroy({ where: { id } });
    return true;
  }
}

module.exports = Empresa;
