const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');

const schema = new mongoose.Schema({
    publicationDate: { type: Date, required: true },
    publicationDateStr: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    edition: { type: String, default: 'Main', trim: true },
    languageId: { type: mongoose.Schema.Types.ObjectId, ref: 'languages', default: null },

    coverImage: { type: String, default: '' },
    pdfKey: { type: String, default: '' },
    pdfUrl: { type: String, default: '' },

    newsIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'news' }],
    price: { type: Number, default: 0 },
    isPaid: { type: Boolean, default: false },

    status: {
        type: String,
        enum: ['GENERATING', 'GENERATED', 'PUBLISHED', 'UNPUBLISHED', 'GENERATION_FAILED'],
        default: 'PUBLISHED'
    },

    totalNews: { type: Number, default: 0 },
    purchaseCount: { type: Number, default: 0 },
    downloadCount: { type: Number, default: 0 },

    generatedAt: { type: Date, default: Date.now },
    createdAtTimestamp: { type: Number, default: Date.now },
    updatedAtTimestamp: { type: Number, default: Date.now }
}, {
    timestamps: true
});

schema.plugin(mongoosePaginate);
schema.index({ publicationDateStr: 1, edition: 1 }, { unique: true });
module.exports = schema;
