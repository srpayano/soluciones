const sq = require('../index').sequelize;
const DT = require('sequelize').DataTypes;

const Plantilla = sq.define('plantilla', {
    id: { type: DT.STRING, primaryKey: true },
    nombre: { type: DT.STRING, allowNull: false },
    tipo: { type: DT.STRING, defaultValue: 'ambos' },
    empresaId: { type: DT.STRING, defaultValue: null },
    empresaName: { type: DT.STRING, defaultValue: '' },
    cliente: { type: DT.STRING, defaultValue: 'general' },
    asunto: { type: DT.STRING, defaultValue: '' },
    mensaje: { type: DT.TEXT, defaultValue: '' },
    variables: { type: DT.JSON, defaultValue: ['nombre','telefono','deuda','motivo'] },
    createdBy: { type: DT.STRING, defaultValue: '' }
}, { tableName: 'plantillas' });

module.exports = Plantilla;
