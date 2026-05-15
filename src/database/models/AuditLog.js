// src/database/models/AuditLog.js
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const AuditLog = sequelize.define('AuditLog', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    action: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    user_id: {
        type: DataTypes.UUID,
        allowNull: true
    },
    username: {
        type: DataTypes.STRING(50),
        allowNull: true
    },
    details: {
        type: DataTypes.JSONB,
        defaultValue: {}
    },
    ip_address: {
        type: DataTypes.STRING(45),
        allowNull: true
    },
    user_agent: {
        type: DataTypes.TEXT,
        allowNull: true
    }
}, {
    tableName: 'audit_logs',
    indexes: [
        { fields: ['action'] },
        { fields: ['user_id'] },
        { fields: ['created_at'] }
    ]
});

module.exports = AuditLog;