// src/database/models/Lead.js
const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    return sequelize.define('Lead', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        first_name: {
            type: DataTypes.STRING(80),
            allowNull: false
        },
        last_name: {
            type: DataTypes.STRING(80),
            allowNull: true
        },
        email: {
            type: DataTypes.STRING(120),
            allowNull: true,
            validate: {
                isEmail: true
            }
        },
        phone: {
            type: DataTypes.STRING(30),
            allowNull: true
        },
        company: {
            type: DataTypes.STRING(120),
            allowNull: true
        },
        source: {
            type: DataTypes.STRING(50),
            allowNull: true
        },
        status: {
            type: DataTypes.ENUM('new', 'contacted', 'qualified', 'proposal', 'won', 'lost'),
            allowNull: false,
            defaultValue: 'new'
        },
        score: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        source_confidence: {
            type: DataTypes.FLOAT,
            allowNull: true
        },
        last_scored_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        notes: {
            type: DataTypes.TEXT,
            allowNull: true
        }
    }, {
        tableName: 'leads'
    });
};