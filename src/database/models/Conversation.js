// src/database/models/Conversation.js
const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    return sequelize.define('Conversation', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        chatwoot_conversation_id: {
            type: DataTypes.STRING(100),
            allowNull: true,
            unique: true
        },
        lead_id: {
            type: DataTypes.UUID,
            allowNull: true
        },
        assigned_user_id: {
            type: DataTypes.UUID,
            allowNull: true
        },
        channel: {
            type: DataTypes.ENUM('web', 'whatsapp', 'facebook', 'instagram', 'email', 'phone'),
            allowNull: false,
            defaultValue: 'web'
        },
        status: {
            type: DataTypes.ENUM('open', 'pending', 'resolved', 'closed'),
            allowNull: false,
            defaultValue: 'open'
        },
        priority: {
            type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
            allowNull: false,
            defaultValue: 'medium'
        },
        first_response_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        closed_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        metadata: {
            type: DataTypes.JSONB,
            allowNull: true
        }
    }, {
        tableName: 'conversations'
    });
};