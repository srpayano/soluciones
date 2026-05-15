const sq = require('../index').sequelize;
const DT = require('sequelize').DataTypes;

const Instancia = sq.define('instancia', {
    id: { type: DT.STRING, primaryKey: true },
    nombre: { type: DT.STRING, allowNull: false },
    empresaId: { type: DT.STRING, allowNull: false },
    evolutionApiUrl: { type: DT.STRING, defaultValue: '' },
    evolutionApiKey: { type: DT.STRING, defaultValue: '' },
    evolutionInstance: { type: DT.STRING, defaultValue: '' },
    phoneNumber: { type: DT.STRING, defaultValue: '' },
    activo: { type: DT.BOOLEAN, defaultValue: true },
    antiBan: { type: DT.JSON, defaultValue: {} },
    schedule: { type: DT.JSON, defaultValue: {} },
    stats: { type: DT.JSON, defaultValue: {} }
}, { tableName: 'instancias' });

module.exports = Instancia;
