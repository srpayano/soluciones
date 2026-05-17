# WS-CRM - WhatsApp Campaign CRM

Sistema de gestión de campañas de WhatsApp con Evolution API.

## Características

- Gestión de campañas de WhatsApp masivas
- Integración con Evolution API
- Base de datos SQLite (sin necesidad de servidor de base de datos)
- Redis para sesiones y cache
- Sincronización con Chatwoot
- Sistema de recordatorios automáticos
- Panel de administración web

## Requisitos

- Node.js 18+
- Redis (opcional, puede ejecutarse internamente)
- Evolution API (instancia de WhatsApp)

## Instalación

1. Clonar el repositorio:
```bash
git clone https://github.com/srpayano/whatsapp-campaing.git
cd whatsapp-campaing
```

2. Instalar dependencias:
```bash
npm install
```

3. Configurar variables de entorno:
```bash
cp .env.example .env
# Editar .env con tus configuraciones
```

4. Iniciar la aplicación:
```bash
npm start
```

## Variables de entorno

Ver `.env.example` para todas las variables disponibles.

### Variables principales:
- `DB_STORAGE`: Ruta al archivo SQLite (default: `./data/ws-crm.db`)
- `REDIS_HOST`: Host de Redis (opcional, default: localhost)
- `REDIS_PORT`: Puerto de Redis (opcional, default: 6379)
- `EVOLUTION_API_URL`: URL de tu instancia Evolution API
- `EVOLUTION_API_KEY`: API key de Evolution API
- `CHATWOOT_URL`: URL de tu instancia Chatwoot
- `CHATWOOT_ACCESS_TOKEN`: Token de acceso de Chatwoot
- `CHATWOOT_ACCOUNT_ID`: ID de cuenta de Chatwoot

## Docker

### Construir y ejecutar:
```bash
docker-compose up -d
```

### Variables de entorno para Docker:
Las mismas variables que para desarrollo, pero asegúrate de configurar:
- `DB_STORAGE=/app/data/ws-crm.db` (para persistencia)
- Volúmenes montados para `/app/data`, `/app/uploads`, `/app/exports`

## Estructura de la base de datos

La aplicación usa SQLite con las siguientes tablas principales:
- `users`: Usuarios del sistema (admin, supervisor, agent)
- `empresas`: Empresas/clientes
- `instancias`: Instancias de Evolution API
- `campaigns`: Campañas de WhatsApp
- `recordatorios`: Recordatorios programados
- `plantillas`: Plantillas de mensajes
- `csv_libraries`: Librerías CSV con variables
- `audit_logs`: Registro de auditoría
- `system_config`: Configuración del sistema

## Migración de datos

Si tienes datos en archivos JSON de versiones anteriores, se migrarán automáticamente a SQLite al primer inicio.

## Desarrollo

```bash
# Modo desarrollo
npm run dev

# Sincronizar base de datos
npm run db:sync

# Reiniciar base de datos (borra todos los datos)
DB_FORCE_SYNC=true npm run db:sync
```

## Licencia

MIT