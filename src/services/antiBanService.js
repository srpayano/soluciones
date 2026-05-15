// src/services/antiBanService.js
'use strict';

function AntiBanService() {
    this.messageLog = new Map();
    this.numberLog = new Map();
    this.templateLog = new Map();
    this.blockReports = [];
    this.paused = false;
    this.pauseReason = null;
}

AntiBanService.prototype.canSendMessage = function(phoneNumber, templateKey, config) {
    if (!config || !config.antiBan || !config.antiBan.enabled) return { allowed: true };
    if (this.paused) return { allowed: false, reason: 'Sistema pausado: ' + this.pauseReason };

    var limits = config.antiBan.limits;
    var now = Date.now();
    var hourAgo = now - 3600000;
    var dayAgo = now - 86400000;

    var hourMsgs = this.getCountInWindow(hourAgo);
    if (hourMsgs >= limits.maxMessagesPerHour) return { allowed: false, reason: 'Limite por hora: ' + limits.maxMessagesPerHour };

    var dayMsgs = this.getCountInWindow(dayAgo);
    if (dayMsgs >= limits.maxMessagesPerDay) return { allowed: false, reason: 'Limite diario: ' + limits.maxMessagesPerDay };

    var numCount = this.getCountForNumber(phoneNumber, hourAgo);
    if (numCount >= limits.maxMessagesPerNumber) return { allowed: false, reason: 'Limite por numero alcanzado' };

    if (templateKey && limits.templateRotationEnabled) {
        var tplCount = this.getTemplateCount(templateKey, hourAgo);
        if (tplCount >= limits.maxSameTemplatePerHour) return { allowed: false, reason: 'Limite de plantilla: ' + templateKey };
    }

    var lastTime = this.getLastMessageTime();
    if (lastTime) {
        var elapsed = (now - lastTime) / 1000;
        var minInterval = limits.minIntervalSeconds || 45;
        if (elapsed < minInterval) {
            return { allowed: false, reason: 'Esperar ' + Math.ceil(minInterval - elapsed) + 's', delay: Math.ceil(minInterval - elapsed) * 1000 };
        }
    }

    var minDelay = (limits.minIntervalSeconds || 45) * 1000;
    var maxDelay = (limits.maxIntervalSeconds || 120) * 1000;
    var randomDelay = Math.floor(Math.random() * (maxDelay - minDelay + 1)) + minDelay;

    return { allowed: true, delay: randomDelay };
};

AntiBanService.prototype.recordMessage = function(phoneNumber, templateKey) {
    var now = Date.now();
    this.messageLog.set(now + '_' + Math.random(), { phone: phoneNumber, template: templateKey, ts: now });

    if (!this.numberLog.has(phoneNumber)) this.numberLog.set(phoneNumber, []);
    this.numberLog.get(phoneNumber).push(now);

    if (templateKey) {
        if (!this.templateLog.has(templateKey)) this.templateLog.set(templateKey, []);
        this.templateLog.get(templateKey).push(now);
    }
    this.cleanup();
};

AntiBanService.prototype.reportBlock = function(phone, reason) {
    this.blockReports.push({ phone: phone, reason: reason, ts: new Date().toISOString() });
    var rate = this.getBlockRate();
    if (rate >= 5) { this.paused = true; this.pauseReason = 'Bloqueos altos: ' + rate.toFixed(1) + '%'; }
    else if (rate >= 2) { console.warn('Anti-ban: tasa de bloqueo ' + rate.toFixed(1) + '%'); }
};

AntiBanService.prototype.getBlockRate = function() {
    var total = this.getCountInWindow(Date.now() - 86400000);
    var blocks = this.blockReports.filter(function(b) { return new Date(b.ts) > new Date(Date.now() - 86400000); }).length;
    return total > 0 ? (blocks / total) * 100 : 0;
};

AntiBanService.prototype.getCountInWindow = function(since) {
    var count = 0;
    for (var entry of this.messageLog.values()) { if (entry.ts >= since) count++; }
    return count;
};

AntiBanService.prototype.getCountForNumber = function(phone, since) {
    var times = this.numberLog.get(phone) || [];
    return times.filter(function(t) { return t >= since; }).length;
};

AntiBanService.prototype.getTemplateCount = function(key, since) {
    var times = this.templateLog.get(key) || [];
    return times.filter(function(t) { return t >= since; }).length;
};

AntiBanService.prototype.getLastMessageTime = function() {
    var last = null;
    for (var entry of this.messageLog.values()) { if (!last || entry.ts > last) last = entry.ts; }
    return last;
};

AntiBanService.prototype.getMetrics = function() {
    var now = Date.now();
    return {
        totalHour: this.getCountInWindow(now - 3600000),
        totalDay: this.getCountInWindow(now - 86400000),
        blocksDay: this.blockReports.filter(function(b) { return new Date(b.ts) > new Date(now - 86400000); }).length,
        blockRate: this.getBlockRate().toFixed(1),
        paused: this.paused,
        pauseReason: this.pauseReason
    };
};

AntiBanService.prototype.unpause = function() { this.paused = false; this.pauseReason = null; };

AntiBanService.prototype.cleanup = function() {
    var dayAgo = Date.now() - 86400000;
    for (var [key, entry] of this.messageLog) { if (entry.ts < dayAgo) this.messageLog.delete(key); }
    for (var [phone, times] of this.numberLog) {
        var f = times.filter(function(t) { return t >= dayAgo; });
        if (f.length === 0) this.numberLog.delete(phone); else this.numberLog.set(phone, f);
    }
};

module.exports = new AntiBanService();
