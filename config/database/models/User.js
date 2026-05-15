const sq = require('../index').sequelize;
const DT = require('sequelize').DataTypes;

const User = sq.define('user', {
    id: { type: DT.STRING, primaryKey: true },
    username: { type: DT.STRING, allowNull: false, unique: true },
    password: { type: DT.STRING, allowNull: false },
    name: { type: DT.STRING, defaultValue: '' },
    email: { type: DT.STRING, defaultValue: '' },
    role: { type: DT.STRING, defaultValue: 'agent' },
    empresaId: { type: DT.STRING, defaultValue: null },
    instanciaIds: { type: DT.JSON, defaultValue: [] },
    active: { type: DT.BOOLEAN, defaultValue: true }
}, { tableName: 'users' });

module.exports = User;
