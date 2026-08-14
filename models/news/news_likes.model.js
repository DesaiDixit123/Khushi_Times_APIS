const mongoose = require('mongoose');

const schema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'users', required: true },
    newsId: { type: mongoose.Schema.Types.ObjectId, ref: 'news', required: true },
    createdAtTimestamp: { type: Number, default: Date.now }
}, {
    timestamps: true
});

schema.index({ userId: 1, newsId: 1 }, { unique: true });
module.exports = schema;
