// src/database/migrations/202604290003-create-conversations.js
'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('conversations', {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.literal('gen_random_uuid()'),
                primaryKey: true,
                allowNull: false
            },
            chatwoot_conversation_id: {
                type: Sequelize.STRING(100),
                allowNull: true,
                unique: true
            },
            lead_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: {
                    model: 'leads',
                    key: 'id'
                },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL'
            },
            assigned_user_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: {
                    model: 'users',
                    key: 'id'
                },
                onUpdate: 'CASCADE',
                onDelete: 'SET NULL'
            },
            channel: {
                type: Sequelize.ENUM('web', 'whatsapp', 'facebook', 'instagram', 'email', 'phone'),
                allowNull: false,
                defaultValue: 'web'
            },
            status: {
                type: Sequelize.ENUM('open', 'pending', 'resolved', 'closed'),
                allowNull: false,
                defaultValue: 'open'
            },
            priority: {
                type: Sequelize.ENUM('low', 'medium', 'high', 'urgent'),
                allowNull: false,
                defaultValue: 'medium'
            },
            first_response_at: {
                type: Sequelize.DATE,
                allowNull: true
            },
            closed_at: {
                type: Sequelize.DATE,
                allowNull: true
            },
            metadata: {
                type: Sequelize.JSONB,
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
        await queryInterface.dropTable('conversations');
    }
};