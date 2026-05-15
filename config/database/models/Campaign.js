const sq = require('../index').sequelize;
const DT = require('sequelize').DataTypes;

const Campaign = sq.define('campaign', {
    id: { type: DT.STRING, primaryKey: true },
    name: { type: DT.STRING, allowNull: false },
    empresaId: { type: DT.STRING, defaultValue: null },
    empresaName: { type: DT.STRING, defaultValue: '' },
    instanciaId: { type: DT.STRING, defaultValue: null },
    instanciaName: { type: DT.STRING, defaultValue: '' },
    template: { type: DT.TEXT, defaultValue: '' },
    csvId: { type: DT.STRING, defaultValue: '' },
    chatwootLabel: { type: DT.STRING, defaultValue: '' },
    status: { type: DT.STRING, defaultValue: 'draft' },
    contacts: { type: DT.JSON, defaultValue: [] },
    schedule: { type: DT.JSON, defaultValue: {} },
    stats: { type: DT.JSON, defaultValue: {} },
    totalContacts: { type: DT.INTEGER, defaultValue: 0 },
    sent: { type: DT.INTEGER, defaultValue: 0 },
    failed: { type: DT.INTEGER, defaultValue: 0 },
    scheduledAt: { type: DT.DATE, defaultValue: null },
    startedAt: { type: DT.DATE, defaultValue: null },
    completedAt: { type: DT.DATE, defaultValue: null }
}, { tableName: 'campaigns' });

module.exports = Campaign;
