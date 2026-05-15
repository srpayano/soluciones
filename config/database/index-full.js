const db = require('../database');
const EmpresaModel = require('./models/Empresa');
const InstanciaModel = require('./models/Instancia');
const UserModel = require('./models/User');
const CampaignModel = require('./models/Campaign');
const RecordatorioModel = require('./models/Recordatorio');
const PlantillaModel = require('./models/Plantilla');

// Associations
InstanciaModel.belongsTo(EmpresaModel, { foreignKey: 'empresaId', targetKey: 'id' });
EmpresaModel.hasMany(InstanciaModel, { foreignKey: 'empresaId', sourceKey: 'id' });
CampaignModel.belongsTo(EmpresaModel, { foreignKey: 'empresaId', targetKey: 'id' });
CampaignModel.belongsTo(InstanciaModel, { foreignKey: 'instanciaId', targetKey: 'id' });

module.exports = {
    sequelize: db.sequelize,
    testConnection: db.testConnection,
    syncDatabase: db.syncDatabase,
    isDbConnected: db.isDbConnected,
    Empresa: EmpresaModel,
    Instancia: InstanciaModel,
    User: UserModel,
    Campaign: CampaignModel,
    Recordatorio: RecordatorioModel,
    Plantilla: PlantillaModel
};
