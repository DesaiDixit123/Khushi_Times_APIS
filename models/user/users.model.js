const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');

const schema = new mongoose.Schema({
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    mobileNumber: { type: String, required: true, trim: true },
    password: { type: String, required: true },
    profilePic: { type: String, default: '' },
    fcmToken: { type: String, default: '' },
    status: { type: Boolean, default: true },
    createdAtTimestamp: { type: Number, default: Date.now },
    updatedAtTimestamp: { type: Number, default: Date.now }
}, {
    timestamps: true
});

schema.plugin(mongoosePaginate);
module.exports = schema;
