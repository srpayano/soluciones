// scripts/sync-db.js
const { syncDatabase, closeConnection } = require('../config/database/index');

async function main() {
    console.log('🔄 Sincronizando base de datos SQLite...');
    
    const force = process.env.DB_FORCE_SYNC === 'true';
    
    try {
        const success = await syncDatabase(force);
        if (success) {
            console.log('✅ Base de datos sincronizada exitosamente');
        } else {
            console.error('❌ Error sincronizando base de datos');
            process.exit(1);
        }
    } catch (error) {
        console.error('❌ Error inesperado:', error);
        process.exit(1);
    } finally {
        await closeConnection();
    }
}

if (require.main === module) {
    main();
}