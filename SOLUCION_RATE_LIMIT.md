# ✅ SOLUCIÓN PARA EL ERROR "TOO MANY REQUESTS" EN WS-CRM

## 🎯 Problema identificado
La aplicación WS-CRM en el repositorio de contacta estaba experimentando errores de "Too many requests" debido a:

1. **Error crítico de rate limiting**: `The Express 'trust proxy' setting is true, which allows anyone to trivially bypass IP-based rate limiting.`
2. **Rate limit global muy restrictivo**: 100 solicitudes por 15 minutos (6.6 solicitudes por minuto)
3. **Falta de rate limits específicos** por tipo de ruta

## 🔧 Cambios implementados

### 1. **Arreglado error de `trust proxy`** (`bot.js` línea 28)
```javascript
// ANTES (problemático):
app.set('trust proxy', true);

// AHORA (seguro):
app.set('trust proxy', 'loopback'); // Solo confiar en loopback para desarrollo
```

**Para producción**, ajustar según el entorno:
- `app.set('trust proxy', 1)` // Confiar en primer proxy
- `app.set('trust proxy', '172.17.0.0/16')` // Para Docker
- `app.set('trust proxy', ['127.0.0.1', '::ffff:127.0.0.1'])` // Para desarrollo

### 2. **Rate limits específicos por tipo de ruta** (en lugar de global)

| Tipo de ruta | Límite anterior | Límite nuevo | Ventaja |
|--------------|----------------|--------------|---------|
| **Login** | 5 intentos/15min | 10 intentos/15min | Más flexible para usuarios |
| **API** | 100 solicitudes/min | 200 solicitudes/min | Duplicado para APIs |
| **Rutas públicas** | No existía | 100 solicitudes/min | Protección básica |
| **Rutas autenticadas** | No existía | 300 solicitudes/min | Más permisivo para usuarios logueados |

### 3. **Middleware de rate limiting específico** (`middleware/rateLimiter.js`)
Creado un sistema modular que:
- Carga configuración dinámicamente desde `SystemConfig`
- Aplica límites diferentes según el tipo de ruta
- Permite ajustes en tiempo real

### 4. **Configuración actualizada** (`models/SystemConfig.js` y `data/system-config.json`)
```json
"security": {
  "rateLimitLogin": { "windowMs": 900000, "max": 10 },
  "rateLimitApi": { "windowMs": 60000, "max": 200 },
  "rateLimitPublic": { "windowMs": 60000, "max": 100 },
  "rateLimitAuth": { "windowMs": 60000, "max": 300 }
}
```

### 5. **Rate limits aplicados a todas las rutas**

| Ruta | Rate limit aplicado |
|------|---------------------|
| `/login` (POST) | `loginLimiter` (10 intentos/15min) |
| `/api/*` | `apiLimiter` (200 solicitudes/min) |
| `/api/users/*` | `apiLimiter` (200 solicitudes/min) |
| `/dashboard/*` | `authLimiter` (300 solicitudes/min) |
| `/dashboard/campanas/*` | `authLimiter` (300 solicitudes/min) |
| `/dashboard/empresas/*` | `authLimiter` (300 solicitudes/min) |
| `/dashboard/csv/*` | `authLimiter` (300 solicitudes/min) |
| `/dashboard/recordatorios/*` | `authLimiter` (300 solicitudes/min) |
| `/dashboard/plantillas/*` | `authLimiter` (300 solicitudes/min) |
| `/dashboard/integraciones/*` | `authLimiter` (300 solicitudes/min) |
| `/dashboard/chatwoot/*` | `authLimiter` (300 solicitudes/min) |
| `/dashboard/reports/*` | `authLimiter` (300 solicitudes/min) |
| `/dashboard/audit/*` | `authLimiter` (300 solicitudes/min) |
| **Rutas públicas** | `publicLimiter` (100 solicitudes/min) |

## 🚀 Pasos para implementar

### 1. Reiniciar la aplicación
```bash
# Detener el proceso actual (si está corriendo)
pkill -f "node bot.js" || true

# Iniciar la aplicación
cd /home/ingjgomez/contacta
npm start
```

### 2. Verificar que no hay errores
Revisar los logs para confirmar que no aparece el error:
```
⚠️ Redis no configurado, usando sesiones en memoria
📋 Registrando rutas...
==================================================
🤖 WS-CRM - WhatsApp Campaign CRM
🌐 Puerto: 3001
💾 DB: SQLite
==================================================
✅ SQLite conectado: /home/ingjgomez/contacta/data/ws-crm.db
✅ SQLite listo
✅ Sistema inicializado
✅ Scheduler de campañas iniciado (intervalo: 2 min)
✅ Scheduler de recordatorios iniciado (intervalo: 1 min)
🔄 Chatwoot label sync: cada 2 horas
```

### 3. Probar los endpoints
```bash
# Probar endpoint de health (sin rate limit)
curl http://localhost:3001/health

# Probar login (con rate limit de 10 intentos/15min)
curl -X POST http://localhost:3001/login -d "username=test&password=test"

# Probar API (con rate limit de 200/min)
curl -H "Authorization: Bearer token" http://localhost:3001/api/config
```

## 📊 Beneficios de los cambios

1. **Eliminación del error crítico**: Ya no aparece `ERR_ERL_PERMISSIVE_TRUST_PROXY`
2. **Mejor experiencia de usuario**: Límites más razonables
3. **Protección específica**: Diferentes límites según el tipo de ruta
4. **Configuración dinámica**: Se puede ajustar sin reiniciar la aplicación
5. **Escalabilidad**: Permite más solicitudes por minuto

## 🔧 Ajustes futuros

Si aún experimentas problemas de "Too many requests", puedes:

1. **Aumentar los límites** editando `data/system-config.json`:
```json
"rateLimitApi": { "windowMs": 60000, "max": 500 }
```

2. **Monitorear el uso** agregando logs en `middleware/rateLimiter.js`

3. **Implementar rate limiting por usuario** en lugar de por IP

4. **Usar Redis para rate limiting distribuido** (si tienes múltiples instancias)

## 📝 Archivos modificados

1. `bot.js` - Arreglado `trust proxy` y rate limit global
2. `middleware/rateLimiter.js` - Nuevo sistema de rate limiting
3. `models/SystemConfig.js` - Valores por defecto actualizados
4. `data/system-config.json` - Configuración actualizada
5. `routes/auth.js` - Rate limit para login
6. `routes/api.js` - Rate limit para API
7. `routes/api-users.js` - Rate limit para usuarios API
8. `routes/dashboard.js` - Rate limit para dashboard
9. `routes/campanas.js` - Rate limit para campañas
10. `routes/empresas.js` - Rate limit para empresas
11. `routes/csv-library.js` - Rate limit para CSV
12. `routes/recordatorios.js` - Rate limit para recordatorios
13. `routes/plantillas.js` - Rate limit para plantillas
14. `routes/integraciones.js` - Rate limit para integraciones
15. `routes/chatwoot-api.js` - Rate limit para Chatwoot
16. `routes/reports.js` - Rate limit para reportes
17. `routes/audit.js` - Rate limit para auditoría

## 🎯 Resultado esperado

- ✅ **Error "Too many requests" resuelto**
- ✅ **Mejor rendimiento** para usuarios autenticados
- ✅ **Protección mantenida** contra ataques de fuerza bruta
- ✅ **Configuración flexible** que se puede ajustar fácilmente
- ✅ **Compatibilidad con proxies** (sin errores de seguridad)