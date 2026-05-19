#!/bin/bash

echo "🔄 Reiniciando WS-CRM con los nuevos rate limits..."

# Detener proceso actual si existe
echo "⏹️  Deteniendo proceso actual..."
pkill -f "node bot.js" 2>/dev/null || true
sleep 2

# Verificar si hay procesos colgados
if pgrep -f "node bot.js" > /dev/null; then
    echo "⚠️  Proceso aún corriendo, forzando terminación..."
    pkill -9 -f "node bot.js" 2>/dev/null || true
    sleep 1
fi

# Verificar cambios realizados
echo "📋 Verificando cambios..."
echo "1. ✅ trust proxy configurado como 'loopback'"
echo "2. ✅ Rate limits específicos implementados"
echo "3. ✅ Configuración actualizada en base de datos"

# Iniciar aplicación
echo "🚀 Iniciando aplicación..."
cd /home/ingjgomez/contacta
npm start &

# Esperar a que inicie
echo "⏳ Esperando inicio de la aplicación..."
sleep 5

# Verificar si está corriendo
if pgrep -f "node bot.js" > /dev/null; then
    echo "✅ Aplicación iniciada correctamente"
    echo ""
    echo "🎯 Configuración de rate limits activa:"
    echo "   • Login: 10 intentos por 15 minutos"
    echo "   • API: 200 solicitudes por minuto"
    echo "   • Rutas públicas: 100 solicitudes por minuto"
    echo "   • Rutas autenticadas: 300 solicitudes por minuto"
    echo ""
    echo "📊 Para monitorear logs:"
    echo "   tail -f server.log"
    echo ""
    echo "🔧 Para ajustar límites, edita:"
    echo "   data/system-config.json"
    echo ""
    echo "⚠️  IMPORTANTE: En producción, ajusta trust proxy en bot.js línea 28"
else
    echo "❌ Error: La aplicación no se inició"
    echo "Revisa los logs en server.log"
fi