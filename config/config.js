// config/config.js
require('dotenv').config();

module.exports = {
    development: {
        storage: process.env.DB_STORAGE || './data/ws-crm.db',
        dialect: 'sqlite',
        logging: console.log
    },
    test: {
        storage: process.env.DB_STORAGE_TEST || './data/ws-crm-test.db',
        dialect: 'sqlite',
        logging: false
    },
    production: {
        storage: process.env.DB_STORAGE || './data/ws-crm.db',
        dialect: 'sqlite',
        logging: false
    }
};