# WS-CRM - WhatsApp Campaign CRM (Soluciones Edition)

Sistema completo de CRM para campañas de WhatsApp con Evolution API y Chatwoot integration.

## 🚀 Características

- 👥 **Gestión de empresas e instancias** - Multi-tenancy
- 📊 **CRM completo** - Campañas, recordatorios, plantillas
- 🤖 **Integración con Evolution API** - Envío masivo de WhatsApp
- 🏷️ **Sincronización con Chatwoot** - Labels y custom attributes
- 📁 **Importación CSV** - Variables personalizables
- ⏰ **Schedulers automáticos** - Campañas y recordatorios programados
- 👮 **Control de anti-ban** - Prevención de bloqueos
- 📈 **Estadísticas y métricas** - Dashboard completo
- 🔐 **Roles de usuario** - Admin, supervisor, agente
- 💾 **Base de datos SQLite** - Sin servidor externo necesario

## 📋 Requisitos

1. **Evolution API** corriendo (ej: `https://chatwoot-evolution-api.ydzupn.easypanel.host`)
2. **Chatwoot** (opcional) - Para sincronización de contactos
3. **Node.js 18+** o **Docker**

## 🛠️ Instalación Rápida

### 1. Clonar repositorio
```bash
git clone https://github.com/srpayano/soluciones.git
cd soluciones
```

### 2. Instalar dependencias
```bash
npm install
```

### 3. Configurar variables de entorno
```bash
cp .env.example .env
# Editar .env con tus credenciales
```

### 4. Iniciar la aplicación
```bash
npm start
```

### 5. Acceder
- 🌐 URL: `http://localhost:3000`
- 👤 Usuario: `admin`
- 🔑 Contraseña: `admin12345*`

## 🐳 Docker

### Construir imagen
```bash
docker build -t ws-crm-soluciones .
```

### Ejecutar contenedor
```bash
docker run -d \
  --name ws-crm-soluciones \
  -p 3000:3000 \
  --env-file .env \
  -v ws-crm-soluciones-data:/app/data \
  --restart unless-stopped \
  ws-crm-soluciones
```

## 🏗️ Arquitectura

### Base de datos
- **SQLite** - Base de datos embebida
- **Migración automática** - De JSON a SQLite
- **Backup automático** - Archivos JSON como respaldo

### Módulos principales
1. **Autenticación** - JWT + sesiones
2. **Empresas** - Multi-tenancy
3. **Instancias** - Configuración por empresa
4. **Plantillas** - Mensajes personalizables
5. **Campañas** - Envíos masivos programados
6. **Recordatorios** - Mensajes individuales
7. **Chatwoot Sync** - Sincronización automática
8. **Dashboard** - Métricas y estadísticas

## 🔧 Configuración

### Variables de entorno (.env)
```env
PORT=3000
SESSION_SECRET=tu_secreto_aqui
NODE_ENV=production

# Chatwoot (opcional)
CHATWOOT_URL=https://tudominio.chatwoot.com
CHATWOOT_API_TOKEN=tu_token
CHATWOOT_ACCOUNT_ID=1

# Evolution API
EVOLUTION_API_URL=https://chatwoot-evolution-api.ydzupn.easypanel.host
EVOLUTION_API_KEY=tu_api_key
```

### Primer acceso
1. Accede a `http://localhost:3000/login`
2. Usa las credenciales por defecto: `admin` / `admin12345*`
3. Cambia la contraseña inmediatamente
4. Configura tu primera empresa e instancia
5. Conecta con Evolution API

## 📁 Estructura del proyecto

```
soluciones/
├── config/          # Configuración de base de datos
├── models/          # Modelos de datos (SQLite)
├── routes/          # Rutas de la API
├── views/           # Templates EJS
├── public/          # Assets estáticos
├── middleware/      # Middleware de autenticación
├── utils/           # Utilidades
├── data/            # Base de datos SQLite y backups
└── uploads/         # Archivos subidos
```

## 🔄 Flujo de trabajo

1. **Crear empresa** → Configurar información básica
2. **Agregar instancia** → Conectar con Evolution API
3. **Crear plantillas** → Mensajes con variables `{nombre}`, `{deuda}`, `{motivo}`
4. **Importar contactos** → CSV o sincronizar con Chatwoot
5. **Crear campaña** → Programar envío masivo
6. **Monitorear** → Dashboard en tiempo real

## 📞 Soporte

- **Repositorio**: https://github.com/srpayano/soluciones
- **Documentación**: En desarrollo
- **Issues**: https://github.com/srpayano/soluciones/issues

## 📄 Licencia

MIT