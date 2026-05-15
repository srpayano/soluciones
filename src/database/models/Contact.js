// src/database/models/Contact.js
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../../config/database');

const Contact = sequelize.define('Contact', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    campaign_id: {
        type: DataTypes.UUID,
        allowNull: false
    },
    nombre: {
        type: DataTypes.STRING(200),
        allowNull: true
    },
    cedula: {
        type: DataTypes.STRING(20),
        allowNull: true
    },
    telefono: {
        type: DataTypes.STRING(20),
        allowNull: false
    },
    deuda: {
        type: DataTypes.DECIMAL(12, 2),
        defaultValue: 0
    },
    empresa: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    estado_deuda: {
        type: DataTypes.STRING(50),
        allowNull: true
    },
    status: {
        type: DataTypes.ENUM('pending', 'sent', 'delivered', 'failed', 'responded', 'located'),
        defaultValue: 'pending'
    },
    sent_at: {
        type: DataTypes.DATE,
        allowNull: true
    },
    responded_at: {
        type: DataTypes.DATE,
        allowNull: true
    },
    error: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    metadata: {
        type: DataTypes.JSONB,
        defaultValue: {}
    }
}, {
    tableName: 'contacts',
    indexes: [
        { fields: ['campaign_id'] },
        { fields: ['telefono'] },
        { fields: ['cedula'] },
        { fields: ['status'] }
    ]
});

module.exports = Contact;