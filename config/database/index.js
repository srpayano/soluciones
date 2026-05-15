const { Sequelize } = require('sequelize');
const path = require('path');
const fs = require('fs');

// SQLite storage path - always available, no server needed
const DATA_DIR = path.join(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = process.env.DB_STORAGE || path.join(DATA_DIR, 'ws-crm.db');

const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: DB_PATH,
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: {
        max: 5,
        min: 1,
        acquire: 30000,
        idle: 10000
    },
    define: {
        timestamps: true,
        underscored: true
    }
});

let dbConnected = false;

async function testConnection() {
    try {
        await sequelize.authenticate();
        dbConnected = true;
        console.log('✅ SQLite conectado:', DB_PATH);
        return true;
    } catch (error) {
        dbConnected = false;
        console.error('❌ SQLite error:', error.message);
        return false;
    }
}

async function syncDatabase(force) {
    try {
        if (force === true) {
            await sequelize.sync({ force: true });
            console.log('✅ SQLite sincronizado (FORCED - tablas recreadas)');
            return true;
        }
        try {
            await sequelize.sync({ alter: true });
            console.log('✅ SQLite sincronizado');
            return true;
        } catch(alterErr) {
            console.warn('⚠️ Alter sync failed, recreando tablas:', alterErr.message);
            await sequelize.sync({ force: true });
            console.log('✅ SQLite recreado (tablas reinicializadas)');
            return true;
        }
    } catch (error) {
        console.error('❌ Error sincronizando SQLite:', error.message);
        return false;
    }
}

async function closeConnection() {
    try { await sequelize.close(); } catch (e) {}
}

function isDbConnected() { return dbConnected; }

module.exports = { sequelize, testConnection, syncDatabase, closeConnection, isDbConnected };
