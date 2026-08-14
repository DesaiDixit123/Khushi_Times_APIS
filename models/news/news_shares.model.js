const mongoose = require('mongoose');

const schema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'users', default: null },
    newsId: { type: mongoose.Schema.Types.ObjectId, ref: 'news', required: true },
    platform: { type: String, default: 'other' },
    createdAtTimestamp: { type: Number, default: Date.now }
}, {
    timestamps: true
});

module.exports = schema;
