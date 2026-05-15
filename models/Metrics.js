const fs = require('fs').promises;
const path = require('path');
const Campaign = require('./Campaign');

class Metrics {
  static async getDashboardStats() {
    try {
      const campaigns = await Campaign.listAll();
      
      const stats = {
        totalCampaigns: campaigns.length,
        activeCampaigns: campaigns.filter(c => c.status === 'active').length,
        pausedCampaigns: campaigns.filter(c => c.status === 'paused').length,
        completedCampaigns: campaigns.filter(c => c.status === 'completed').length,
        totalContacts: 0,
        totalSent: 0,
        totalFailed: 0,
        totalPending: 0,
        successRate: 0
      };

      campaigns.forEach(c => {
        stats.totalContacts += c.contactCount || 0;
        stats.totalSent += c.stats?.sent || 0;
        stats.totalFailed += c.stats?.failed || 0;
        stats.totalPending += c.stats?.pending || 0;
      });

      if (stats.totalSent > 0) {
        stats.successRate = Math.round((stats.totalSent / (stats.totalSent + stats.totalFailed)) * 100);
      }

      return stats;
    } catch (error) {
      console.error('Error obteniendo estadísticas:', error);
      return {
        totalCampaigns: 0,
        activeCampaigns: 0,
        pausedCampaigns: 0,
        completedCampaigns: 0,
        totalContacts: 0,
        totalSent: 0,
        totalFailed: 0,
        totalPending: 0,
        successRate: 0
      };
    }
  }

  static async getCampaignStatusDistribution() {
    const campaigns = await Campaign.listAll();
    
    return {
      labels: ['Activas', 'Pausadas', 'Completadas', 'Borrador'],
      data: [
        campaigns.filter(c => c.status === 'active').length,
        campaigns.filter(c => c.status === 'paused').length,
        campaigns.filter(c => c.status === 'completed').length,
        campaigns.filter(c => c.status === 'draft' || c.status === 'cancelled').length
      ],
      colors: ['#22c55e', '#f59e0b', '#3b82f6', '#94a3b8']
    };
  }

  static async getRecentActivity() {
    try {
      const auditPath = path.join(__dirname, '../data/audit.json');
      let activities = [];
      
      try {
        const data = await fs.readFile(auditPath, 'utf8');
        activities = JSON.parse(data);
      } catch (e) {
        return [];
      }

      return activities
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice(0, 10)
        .map(a => ({
          action: a.action,
          user: a.user,
          timestamp: a.timestamp,
          details: a.details || ''
        }));
    } catch (error) {
      console.error('Error obteniendo actividad reciente:', error);
      return [];
    }
  }

  static async getCampaignSuccessRates() {
    const campaigns = await Campaign.listAll();
    
    return campaigns
      .filter(c => c.stats && (c.stats.sent > 0 || c.stats.failed > 0))
      .map(c => {
        const total = c.stats.sent + c.stats.failed;
        return {
          name: c.name,
          rate: total > 0 ? Math.round((c.stats.sent / total) * 100) : 0,
          sent: c.stats.sent,
          failed: c.stats.failed
        };
      })
      .slice(0, 5);
  }
}

module.exports = Metrics;
