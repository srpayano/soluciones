const sq = require('../index').sequelize;
const DT = require('sequelize').DataTypes;

const Recordatorio = sq.define('recordatorio', {
    id: { type: DT.STRING, primaryKey: true },
    titulo: { type: DT.STRING, allowNull: false },
    nombre: { type: DT.STRING, defaultValue: '' },
    telefono: { type: DT.STRING, defaultValue: '' },
    empresaId: { type: DT.STRING, defaultValue: '' },
    empresaName: { type: DT.STRING, defaultValue: '' },
    instanciaId: { type: DT.STRING, defaultValue: '' },
    instanciaName: { type: DT.STRING, defaultValue: '' },
    csvId: { type: DT.STRING, defaultValue: '' },
    chatwootLabel: { type: DT.STRING, defaultValue: '' },
    mensaje: { type: DT.TEXT, defaultValue: '' },
    variables: { type: DT.JSON, defaultValue: {} },
    fechaEnvio: { type: DT.DATE, allowNull: false },
    status: { type: DT.STRING, defaultValue: 'pending' },
    sentAt: { type: DT.DATE, defaultValue: null },
    error: { type: DT.TEXT, defaultValue: null },
    createdBy: { type: DT.STRING, defaultValue: '' }
}, { tableName: 'recordatorios' });

module.exports = Recordatorio;
