const mongoose = require('mongoose');

const schema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'users', default: null },
    newsId: { type: mongoose.Schema.Types.ObjectId, ref: 'news', required: true },
    ipAddress: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    createdAtTimestamp: { type: Number, default: Date.now }
}, {
    timestamps: true
});

module.exports = schema;
