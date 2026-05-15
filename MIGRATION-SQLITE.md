# Migración a SQLite - Cambios Realizados

## Resumen
Se ha eliminado completamente PostgreSQL del proyecto WS-CRM y se ha migrado a SQLite como única base de datos.

## Cambios realizados

### 1. Configuración de base de datos
- **Archivo**: `config/config.js`
  - Eliminadas todas las configuraciones de PostgreSQL
  - Configuración simplificada para SQLite únicamente
  - Solo se usa la variable `DB_STORAGE` para especificar la ruta del archivo SQLite

### 2. Docker
- **Archivo**: `Dockerfile`
  - Eliminada la instalación de PostgreSQL (`postgresql postgresql-contrib`)
  - Mantenido solo Redis y herramientas básicas
  - Comando CMD cambiado a `node server.js`

- **Archivo**: `docker-compose.yml`
  - Eliminado el servicio `postgres`
  - Eliminado el volumen `pg-data`
  - Eliminadas las variables de entorno de PostgreSQL (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`)
  - Agregada variable `DB_STORAGE=/app/data/ws-crm.db`
  - Eliminada la dependencia de `postgres` en `depends_on`

- **Archivo**: `docker-entrypoint.sh`
  - Eliminada toda la lógica de inicialización de PostgreSQL (~120 líneas)
  - Mantenida solo la lógica de Redis
  - Script simplificado significativamente

### 3. Dependencias
- **Archivo**: `package.json`
  - Mantenido `sqlite3@5.1.7`
  - Eliminado `sequelize-cli` de devDependencies
  - Actualizados los scripts:
    - `db:migrate`, `db:migrate:undo`, `db:seed`, `db:seed:undo` → eliminados
    - Agregados `db:sync` y `db:reset` para sincronización SQLite

### 4. Scripts de sincronización
- **Archivo**: `scripts/sync-db.js`
  - Nuevo script para sincronizar la base de datos SQLite
  - Reemplaza las migraciones de Sequelize CLI

### 5. Variables de entorno
- **Archivo**: `.env.example`
  - Eliminadas variables de PostgreSQL:
    - `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSL`
  - Agregada variable `DB_STORAGE=./data/ws-crm.db`
  - Agregadas variables de Redis separadas: `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`

### 6. Documentación
- **Archivo**: `README.md`
  - Documentación actualizada para reflejar el uso de SQLite
  - Instrucciones simplificadas de instalación
  - Sección de Docker actualizada

### 7. Archivos eliminados
- **Archivo**: `.sequelizerc` (vacío)
  - Ya no se necesita Sequelize CLI

## Beneficios de la migración

1. **Simplificación**: Sin necesidad de servidor de base de datos separado
2. **Portabilidad**: Base de datos en un solo archivo
3. **Facilidad de backup**: Solo copiar el archivo `.db`
4. **Rendimiento**: SQLite es más que suficiente para este uso
5. **Reducción de dependencias**: Menos servicios en Docker

## Notas importantes

1. **Migración automática**: Los datos existentes en archivos JSON se migrarán automáticamente a SQLite al primer inicio
2. **Persistencia**: En Docker, montar volumen en `/app/data` para persistir la base de datos
3. **Backup**: Realizar backups periódicos del archivo `ws-crm.db`
4. **Rendimiento**: SQLite maneja bien hasta ~100k registros para este caso de uso

## Cómo probar

1. **Localmente**:
```bash
npm install
npm run db:sync
npm start
```

2. **Con Docker**:
```bash
docker-compose up -d
```

3. **Forzar reseteo** (borra todos los datos):
```bash
DB_FORCE_SYNC=true npm run db:sync
```

## Solución de problemas

- **Error "database is locked"**: SQLite es single-writer, asegúrate de que solo una instancia esté accediendo a la base de datos
- **Espacio en disco**: SQLite archivos pueden crecer, monitorear el tamaño de `ws-crm.db`
- **Backups**: Hacer backup del archivo `.db` antes de actualizaciones importantes