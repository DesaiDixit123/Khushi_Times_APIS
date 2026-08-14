const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');

const schema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'users', required: true },
    newsId: { type: mongoose.Schema.Types.ObjectId, ref: 'news', required: true },
    comment: { type: String, required: true, trim: true },
    status: { type: Boolean, default: true },
    createdAtTimestamp: { type: Number, default: Date.now },
    updatedAtTimestamp: { type: Number, default: Date.now }
}, {
    timestamps: true
});

schema.plugin(mongoosePaginate);
module.exports = schema;
