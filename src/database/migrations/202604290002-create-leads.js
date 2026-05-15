// src/database/migrations/202604290002-create-leads.js
'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('leads', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.literal('gen_random_uuid()'),
                primaryKey: true,
                allowNull: false
            },
            first_name: {
                type: Sequelize.STRING(80),
                allowNull: false
            },
            last_name: {
                type: Sequelize.STRING(80),
                allowNull: true
            },
            email: {
                type: Sequelize.STRING(120),
                allowNull: true
            },
            phone: {
                type: Sequelize.STRING(30),
                allowNull: true
            },
            company: {
                type: Sequelize.STRING(120),
                allowNull: true
            },
            source: {
                type: Sequelize.STRING(50),
                allowNull: true
            },
            status: {
                type: Sequelize.ENUM('new', 'contacted', 'qualified', 'proposal', 'won', 'lost'),
                allowNull: false,
                defaultValue: 'new'
            },
            score: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            source_confidence: {
                type: Sequelize.FLOAT,
                allowNull: true
            },
            last_scored_at: {
                type: Sequelize.DATE,
                allowNull: true
            },
            notes: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            }
        });
    },

    async down(queryInterface) {
        await queryInterface.dropTable('leads');
    }
};