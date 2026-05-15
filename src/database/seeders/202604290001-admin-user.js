// src/database/seeders/202604290001-admin-user.js
'use strict';

const bcrypt = require('bcryptjs');

module.exports = {
    async up(queryInterface) {
        const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'CHANGE_ME_NOW', 10);

        await queryInterface.bulkInsert('users', [{
            id: require('crypto').randomUUID(),
            username: process.env.ADMIN_USERNAME || 'admin',
            email: process.env.ADMIN_EMAIL || 'admin@example.com',
            password_hash: passwordHash,
            full_name: 'Administrador Inicial',
            role: 'admin',
            is_active: true,
            created_at: new Date(),
            updated_at: new Date()
        }], {});
    },

    async down(queryInterface) {
        await queryInterface.bulkDelete('users', {
            username: process.env.ADMIN_USERNAME || 'admin'
        }, {});
    }
};