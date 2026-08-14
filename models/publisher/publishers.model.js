const mongoose = require("mongoose");
const mongoosePaginate = require("mongoose-paginate-v2");

const schema = new mongoose.Schema({
    // Step 1: Account Details
    fullName: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },
    mobileNumber: {
        type: String,
        required: true,
        trim: true
    },
    password: {
        type: String,
        required: true
    },

    // Step 2: Publisher Type
    publisherType: {
        type: mongoose.Types.ObjectId,
        required: true
    },

    // Step 3: Publisher Details
    organizationName: {
        type: String,
        default: "",
        trim: true
    },
    publicationName: {
        type: String,
        required: true,
        trim: true
    },
    organizationType: {
        type: mongoose.Types.ObjectId,
        required: true
    },
    publisherLogo: {
        type: String,
        default: ""
    },
    aboutPublisher: {
        type: String,
        default: "",
        trim: true
    },
    websiteUrl: {
        type: String,
        default: "",
        trim: true
    },
    establishedYear: {
        type: Number,
        default: null
    },

    // Step 4: Contact Details & Location
    officialEmail: {
        type: String,
        default: "",
        trim: true,
        lowercase: true
    },
    officialMobile: {
        type: String,
        default: "",
        trim: true
    },
    whatsappNumber: {
        type: String,
        default: "",
        trim: true
    },
    alternativeContactNumber: {
        type: String,
        default: "",
        trim: true
    },

    country: {
        type: String,
        default: "",
        trim: true
    },
    state: {
        type: String,
        default: "",
        trim: true
    },
    district: {
        type: String,
        default: "",
        trim: true
    },
    city: {
        type: String,
        default: "",
        trim: true
    },
    area: {
        type: String,
        default: "",
        trim: true
    },
    address: {
        type: String,
        required: true,
        trim: true
    },
    pincode: {
        type: String,
        required: true,
        trim: true
    },

    // Step 5: News Profile
    languages: [{
        type: mongoose.Types.ObjectId
    }],
    newsCategories: [{
        type: mongoose.Types.ObjectId
    }],
    coverageTypes: [{
        type: mongoose.Types.ObjectId
    }],

    // Step 6: Authorized Person
    authorizedPersonName: {
        type: String,
        required: true,
        trim: true
    },
    designation: {
        type: mongoose.Types.ObjectId,
        required: true
    },
    authorizedMobile: {
        type: String,
        required: true,
        trim: true
    },
    authorizedEmail: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },

    // Step 7: Terms
    termsAccepted: {
        type: Boolean,
        required: true,
        default: false
    },
    privacyPolicyAccepted: {
        type: Boolean,
        required: true,
        default: false
    },
    informationConfirmed: {
        type: Boolean,
        required: true,
        default: false
    },

    // Status & Workflow
    status: {
        type: String,
        enum: ['PENDING', 'APPROVED', 'REJECTED'],
        default: 'PENDING'
    },
    rejectionReason: {
        type: String,
        default: ""
    },
    approvedBy: {
        type: mongoose.Types.ObjectId,
        default: null
    },
    approvedAt: {
        type: Date,
        default: null
    },
    rejectedBy: {
        type: mongoose.Types.ObjectId,
        default: null
    },
    rejectedAt: {
        type: Date,
        default: null
    },

    fcm_token: {
        type: String,
        default: ""
    },
    createdAtTimestamp: {
        type: Number,
        default: () => Date.now()
    },
    updatedAtTimestamp: {
        type: Number,
        default: () => Date.now()
    }
}, { timestamps: true, strict: true, autoIndex: true });

schema.plugin(mongoosePaginate);
module.exports = schema;
