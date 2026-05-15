// src/database/models/index.js
const { sequelize } = require('../../../config/database');
const logger = require('../../utils/logger');

const UserModel = require('./User');
const LeadModel = require('./Lead');
const ConversationModel = require('./Conversation');

const User = UserModel(sequelize);
const Lead = LeadModel(sequelize);
const Conversation = ConversationModel(sequelize);

// Relaciones
User.hasMany(Conversation, {
    foreignKey: 'assigned_user_id',
    as: 'conversations'
});

Conversation.belongsTo(User, {
    foreignKey: 'assigned_user_id',
    as: 'assignedUser'
});

Lead.hasMany(Conversation, {
    foreignKey: 'lead_id',
    as: 'conversations'
});

Conversation.belongsTo(Lead, {
    foreignKey: 'lead_id',
    as: 'lead'
});

const db = {
    sequelize,
    User,
    Lead,
    Conversation
};

async function initModels() {
    try {
        await sequelize.authenticate();
        logger.info('Modelos Sequelize inicializados correctamente');
        return db;
    } catch (error) {
        logger.error('Error inicializando modelos: ' + error.message);
        throw error;
    }
}

module.exports = {
    ...db,
    initModels
};