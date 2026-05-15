const fs = require('fs').promises;
const path = require('path');

class Templates {
  constructor(data) {
    this.id = data.id || Date.now().toString();
    this.name = data.name;
    this.content = data.content;
    this.type = data.type || 'general'; // welcome, reminder, followup, located
    this.empresa = data.empresa || 'all';
    this.active = data.active !== undefined ? data.active : true;
    this.variables = data.variables || [];
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = data.updatedAt || new Date().toISOString();
  }

  static async getTemplatesFilePath() {
    const dataDir = path.join(__dirname, '../data');
    await fs.mkdir(dataDir, { recursive: true });
    return path.join(dataDir, 'templates.json');
  }

  async save() {
    const templatesFile = await Templates.getTemplatesFilePath();
    this.updatedAt = new Date().toISOString();
    
    let templates = [];
    try {
      const data = await fs.readFile(templatesFile, 'utf8');
      templates = JSON.parse(data);
    } catch (e) {}

    const index = templates.findIndex(t => t.id === this.id);
    if (index !== -1) {
      templates[index] = this;
    } else {
      templates.push(this);
    }

    await fs.writeFile(templatesFile, JSON.stringify(templates, null, 2));
    return this;
  }

  static async findAll() {
    try {
      const templatesFile = await Templates.getTemplatesFilePath();
      const data = await fs.readFile(templatesFile, 'utf8');
      const templates = JSON.parse(data);
      return templates.map(t => new Templates(t));
    } catch (error) {
      return Templates.getDefaultTemplates();
    }
  }

  static async findById(id) {
    const templates = await Templates.findAll();
    return templates.find(t => t.id === id) || null;
  }

  static async getDefaultTemplates() {
    const defaults = [
      new Templates({
        name: 'Bienvenida',
        content: '¡Hola! Somos {empresa}. ¿En qué podemos ayudarte?',
        type: 'welcome',
        variables: ['empresa']
      }),
      new Templates({
        name: 'Recordatorio de Pago',
        content: 'Hola {nombre}, te recordamos que tienes un saldo pendiente de {deuda}. Por favor comunícate con nosotros.',
        type: 'reminder',
        variables: ['nombre', 'deuda']
      }),
      new Templates({
        name: 'Seguimiento',
        content: 'Hola {nombre}, ¿pudiste revisar la información que te enviamos? Estamos para ayudarte.',
        type: 'followup',
        variables: ['nombre']
      }),
      new Templates({
        name: 'Deudor Localizado',
        content: 'Gracias {nombre} por confirmar tu información. Un agente se comunicará contigo pronto.',
        type: 'located',
        variables: ['nombre']
      })
    ];
    
    // Guardar templates por defecto
    for (const t of defaults) {
      await t.save();
    }
    
    return defaults;
  }

  async delete() {
    const templatesFile = await Templates.getTemplatesFilePath();
    let templates = [];
    try {
      const data = await fs.readFile(templatesFile, 'utf8');
      templates = JSON.parse(data);
    } catch (e) {
      return false;
    }

    templates = templates.filter(t => t.id !== this.id);
    await fs.writeFile(templatesFile, JSON.stringify(templates, null, 2));
    return true;
  }
}

module.exports = Templates;
