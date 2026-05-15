// utils/migrateJsonToSqlite.js
// Migra datos de archivos JSON existentes a SQLite al iniciar
const fs = require('fs').promises;
const path = require('path');

async function migrateJsonToSqlite() {
    const dataDir = path.join(process.cwd(), 'data');
    const markerFile = path.join(dataDir, '.migrated-to-sqlite');

    // Check if already migrated
    try {
        await fs.access(markerFile);
        console.log('✅ Datos ya migrados a SQLite anteriormente');
        return false;
    } catch (e) {
        // Not migrated yet, proceed
    }

    console.log('🔄 Migrando datos JSON a SQLite...');
    let migrated = false;

    // Migrate users
    try {
        const usersData = await fs.readFile(path.join(dataDir, 'users.json'), 'utf8');
        const users = JSON.parse(usersData);
        if (users.length > 0) {
            const DB = require('../config/database/index-full').User;
            for (const u of users) {
                try {
                    await DB.upsert({
                        id: u.id, username: u.username, email: u.email,
                        password: u.password, role: u.role || 'agent',
                        active: u.active !== undefined ? u.active : true,
                        empresaId: u.empresaId || null,
                        instanciaIds: u.instanciaIds || []
                    });
                } catch(e) { console.warn('  user migration error:', u.username, e.message); }
            }
            console.log(`  ✅ ${users.length} usuarios migrados`);
            migrated = true;
        }
    } catch(e) {}

    // Migrate empresas
    try {
        const data = await fs.readFile(path.join(dataDir, 'empresas.json'), 'utf8');
        const items = JSON.parse(data);
        if (items.length > 0) {
            const DB = require('../config/database/index-full').Empresa;
            for (const item of items) {
                try {
                    await DB.upsert({
                        id: item.id, nombre: item.nombre,
                        logo: item.logo || '', color: item.color || '#667eea',
                        activo: item.activo !== undefined ? item.activo : true
                    });
                } catch(e) { console.warn('  empresa migration error:', e.message); }
            }
            console.log(`  ✅ ${items.length} empresas migradas`);
            migrated = true;
        }
    } catch(e) {}

    // Migrate instancias
    try {
        const data = await fs.readFile(path.join(dataDir, 'instancias.json'), 'utf8');
        const items = JSON.parse(data);
        if (items.length > 0) {
            const DB = require('../config/database/index-full').Instancia;
            for (const item of items) {
                try {
                    await DB.upsert({
                        id: item.id, empresaId: item.empresaId, nombre: item.nombre,
                        evolutionApiUrl: item.evolutionApiUrl || '',
                        evolutionApiKey: item.evolutionApiKey || '',
                        evolutionInstance: item.evolutionInstance || '',
                        phoneNumber: item.phoneNumber || '',
                        activo: item.activo !== undefined ? item.activo : true,
                        antiBan: item.antiBan || {},
                        schedule: item.schedule || {},
                        stats: item.stats || {}
                    });
                } catch(e) { console.warn('  instancia migration error:', e.message); }
            }
            console.log(`  ✅ ${items.length} instancias migradas`);
            migrated = true;
        }
    } catch(e) {}

    // Migrate plantillas
    try {
        const data = await fs.readFile(path.join(dataDir, 'plantillas.json'), 'utf8');
        const items = JSON.parse(data);
        if (items.length > 0) {
            const DB = require('../config/database/index-full').Plantilla;
            for (const item of items) {
                try {
                    await DB.upsert({
                        id: item.id, nombre: item.nombre, tipo: item.tipo || 'ambos',
                        empresaId: item.empresaId || '', empresaName: item.empresaName || '',
                        cliente: item.cliente || 'general', asunto: item.asunto || '',
                        mensaje: item.mensaje || '', variables: item.variables || [],
                        createdBy: item.createdBy || ''
                    });
                } catch(e) { console.warn('  plantilla migration error:', e.message); }
            }
            console.log(`  ✅ ${items.length} plantillas migradas`);
            migrated = true;
        }
    } catch(e) {}

    // Migrate recordatorios
    try {
        const data = await fs.readFile(path.join(dataDir, 'recordatorios.json'), 'utf8');
        const items = JSON.parse(data);
        if (items.length > 0) {
            const DB = require('../config/database/index-full').Recordatorio;
            for (const item of items) {
                try {
                    await DB.upsert({
                        id: item.id, titulo: item.titulo || '', nombre: item.nombre || '',
                        telefono: item.telefono || '', empresaId: item.empresaId || '',
                        empresaName: item.empresaName || '', instanciaId: item.instanciaId || '',
                        instanciaName: item.instanciaName || '', mensaje: item.mensaje || '',
                        variables: item.variables || {},
                        fechaEnvio: item.fechaEnvio || new Date(),
                        status: item.status || 'pending', createdBy: item.createdBy || '',
                        sentAt: item.sentAt || null, error: item.error || null
                    });
                } catch(e) { console.warn('  recordatorio migration error:', e.message); }
            }
            console.log(`  ✅ ${items.length} recordatorios migrados`);
            migrated = true;
        }
    } catch(e) {}

    // Migrate system-config
    try {
        const data = await fs.readFile(path.join(dataDir, 'system-config.json'), 'utf8');
        const config = JSON.parse(data);
        const SystemConfig = require('../models/SystemConfig');
        const sc = new SystemConfig(config);
        await sc.save();
        console.log('  ✅ system-config migrado');
        migrated = true;
    } catch(e) {}

    // Migrate audit-logs
    try {
        const data = await fs.readFile(path.join(dataDir, 'audit-logs.json'), 'utf8');
        const logs = JSON.parse(data);
        if (logs.length > 0) {
            const AuditLog = require('../models/AuditLog');
            const DB = AuditLog._DB();
            for (const log of logs.slice(0, 2000)) {
                try {
                    await DB.create({
                        id: log.id || Date.now().toString(),
                        action: log.action, username: log.username,
                        details: log.details || {},
                        timestamp: log.timestamp || new Date()
                    });
                } catch(e) {}
            }
            console.log(`  ✅ ${Math.min(logs.length, 2000)} audit logs migrados`);
            migrated = true;
        }
    } catch(e) {}

    // Mark as migrated
    if (migrated) {
        await fs.writeFile(markerFile, new Date().toISOString());
        console.log('✅ Migración JSON -> SQLite completada');
    } else {
        console.log('ℹ️ No se encontraron datos JSON para migrar');
        await fs.writeFile(markerFile, new Date().toISOString());
    }

    return migrated;
}

module.exports = { migrateJsonToSqlite };
