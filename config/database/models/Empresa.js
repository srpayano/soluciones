const sq = require('../index').sequelize;
const DT = require('sequelize').DataTypes;

const Empresa = sq.define('empresa', {
    id: { type: DT.STRING, primaryKey: true },
    nombre: { type: DT.STRING, allowNull: false },
    logo: { type: DT.STRING, defaultValue: '' },
    color: { type: DT.STRING, defaultValue: '#667eea' },
    activo: { type: DT.BOOLEAN, defaultValue: true }
}, { tableName: 'empresas' });

module.exports = Empresa;
