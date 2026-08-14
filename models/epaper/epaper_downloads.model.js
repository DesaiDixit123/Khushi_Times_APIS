const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');

const schema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'users', default: null },
    epaperId: { type: mongoose.Schema.Types.ObjectId, ref: 'epapers', required: true },
    ipAddress: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    downloadedAt: { type: Date, default: Date.now },
    createdAtTimestamp: { type: Number, default: Date.now }
}, {
    timestamps: true
});

schema.plugin(mongoosePaginate);
module.exports = schema;
