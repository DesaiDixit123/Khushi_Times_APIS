const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');

const schema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'users', required: true },
    newsId: { type: mongoose.Schema.Types.ObjectId, ref: 'news', required: true },
    createdAtTimestamp: { type: Number, default: Date.now }
}, {
    timestamps: true
});

schema.plugin(mongoosePaginate);
schema.index({ userId: 1, newsId: 1 }, { unique: true });
module.exports = schema;
