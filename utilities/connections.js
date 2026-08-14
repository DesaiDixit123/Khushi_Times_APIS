require("dotenv").config();
let mongoose = require('mongoose');

let mongoDB = mongoose.createConnection(process.env.MONGO_URI, {
    bufferCommands: false,            
    connectTimeoutMS: 15000,         
    socketTimeoutMS: 45000,          
    serverSelectionTimeoutMS: 15000, 
    heartbeatFrequencyMS: 10000,     
    family: 4,                       
    tls: process.env.MONGO_TLS ? process.env.MONGO_TLS === 'true' : true,                       
    tlsAllowInvalidCertificates: true,
    retryWrites: true,
});

mongoDB.once('open', () => {
    console.log('✅ Secondary DB connection ready (connections.js)');
});
mongoDB.on('error', (err) => {
    console.error('❌ Secondary DB connection error:', err);
});

module.exports = mongoDB;