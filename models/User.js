const bcrypt = require('bcryptjs');

class User {
  constructor(data) {
    this.id = data.id || Date.now().toString();
    this.username = data.username;
    this.email = data.email;
    this.password = data.password;
    this.role = data.role || 'agent';
    this.active = data.active !== undefined ? data.active : true;
    this.createdAt = data.createdAt || new Date().toISOString();
    this.lastLogin = data.lastLogin || null;
    this.empresaId = data.empresaId || null;
    this.instanciaIds = data.instanciaIds || [];
  }

  static _DB() {
    return require('../config/database/index-full').User;
  }

  async save() {
    const DB = User._DB();
    await DB.upsert({
      id: this.id,
      username: this.username,
      email: this.email,
      password: this.password,
      role: this.role,
      active: this.active,
      empresaId: this.empresaId,
      instanciaIds: this.instanciaIds,
      lastLogin: this.lastLogin
    });
    return this;
  }

  static async findById(id) {
    const DB = User._DB();
    const row = await DB.findByPk(id);
    return row ? new User(row.toJSON()) : null;
  }

  static async findByUsername(username) {
    const DB = User._DB();
    const row = await DB.findOne({ where: { username } });
    return row ? new User(row.toJSON()) : null;
  }

  static async authenticate(username, password) {
    const user = await User.findByUsername(username);
    if (!user) return null;
    if (!user.active) return null;
    const isValid = await bcrypt.compare(password, user.password);
    if (isValid) {
      user.lastLogin = new Date().toISOString();
      await user.save();
      return user;
    }
    return null;
  }

  static async create(userData) {
    const hashedPassword = await bcrypt.hash(userData.password, 10);
    const user = new User({ ...userData, password: hashedPassword });
    return await user.save();
  }

  static async findAll() {
    const DB = User._DB();
    const rows = await DB.findAll({ order: [['created_at', 'DESC']] });
    return rows.map(r => new User(r.toJSON()));
  }

  static async update(id, updates) {
    const DB = User._DB();
    if (updates.password) {
      updates.password = await bcrypt.hash(updates.password, 10);
    }
    await DB.update(updates, { where: { id } });
    const row = await DB.findByPk(id);
    return row ? new User(row.toJSON()) : null;
  }

  static async delete(id, hardDelete) {
    const DB = User._DB();
    if (hardDelete === true) {
      await DB.destroy({ where: { id } });
    } else {
      await DB.update({ active: false, deletedAt: new Date().toISOString() }, { where: { id } });
    }
    return true;
  }

  static async initializeAdmin() {
    const adminUsername = process.env.ADMIN_USERNAME || 'admin';
    const adminExists = await User.findByUsername(adminUsername);
    if (adminExists) {
      console.log('✅ Admin ya existe');
      return;
    }
    console.log('🔧 Creando admin...');
    await User.create({
      username: adminUsername,
      email: process.env.ADMIN_EMAIL || 'admin@ws-crm.com',
      password: process.env.ADMIN_PASSWORD || 'admin12345*',
      role: 'admin'
    });
    console.log('✅ Admin creado en SQLite');
  }

  async getAvailableInstances() {
    const Instancia = require('./Instancia');
    if (this.role === 'admin') return await Instancia.findAll();
    if (this.role === 'supervisor') return await Instancia.findByEmpresa(this.empresaId);
    const all = await Instancia.findAll();
    return all.filter(i => this.instanciaIds.includes(i.id));
  }

  async getAvailableEmpresas() {
    const Empresa = require('./Empresa');
    if (this.role === 'admin') return await Empresa.findAll();
    const empresa = await Empresa.findById(this.empresaId);
    return empresa ? [empresa] : [];
  }

  hasPermission(permission) {
    const permissions = {
      admin: ['manage_users', 'manage_empresas', 'manage_instancias', 'manage_campaigns', 'view_all_conversations', 'export_data', 'manage_settings', 'view_reports', 'send_campaigns'],
      supervisor: ['manage_campaigns', 'view_all_conversations', 'export_data', 'view_reports', 'send_campaigns'],
      agent: ['view_own_conversations', 'send_campaigns']
    };
    const rolePerms = permissions[this.role];
    return rolePerms && rolePerms.includes(permission) || false;
  }
}

User.ROLES = { ADMIN: 'admin', SUPERVISOR: 'supervisor', AGENT: 'agent' };

module.exports = User;
