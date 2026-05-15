// src/database/models/Campaign.js
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Campaign = sequelize.define('Campaign', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    name: {
        type: DataTypes.STRING(200),
        allowNull: false
    },
    template: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    status: {
        type: DataTypes.ENUM('draft', 'active', 'paused', 'completed', 'cancelled'),
        defaultValue: 'draft'
    },
    schedule: {
        type: DataTypes.JSONB,
        defaultValue: {
            enabled: true,
            weekdays: {
                monday: { enabled: true, start: '08:00', end: '17:00' },
                tuesday: { enabled: true, start: '08:00', end: '17:00' },
                wednesday: { enabled: true, start: '08:00', end: '17:00' },
                thursday: { enabled: true, start: '08:00', end: '17:00' },
                friday: { enabled: true, start: '08:00', end: '17:00' },
                saturday: { enabled: true, start: '09:00', end: '13:00' },
                sunday: { enabled: false, start: '00:00', end: '00:00' }
            }
        }
    },
    stats: {
        type: DataTypes.JSONB,
        defaultValue: { sent: 0, delivered: 0, failed: 0, pending: 0 }
    },
    created_by: {
        type: DataTypes.UUID,
        allowNull: true
    },
    company_id: {
        type: DataTypes.UUID,
        allowNull: true
    }
}, {
    tableName: 'campaigns',
    indexes: [
        { fields: ['status'] },
        { fields: ['created_by'] },
        { fields: ['company_id'] }
    ]
});

module.exports = Campaign;