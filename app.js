const dotenv = require('dotenv').config();
const cors = require('cors');
var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
let mongoose = require("mongoose");
const CronJob = require('cron').CronJob;
var axios = require('axios');
var app = express();

app.use(cors())

app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');
app.use(logger('dev'));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: false, limit: '50mb' }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

const LocalUploader = require('./utilities/localUploader');
app.use('/uploads', (req, res, next) => {
  const fs = require('fs');
  const localPath = path.join(LocalUploader.getResolvedDir(), req.path);
  if (fs.existsSync(localPath)) {
    return next();
  } else {
    return res.redirect('https://apis.bambamcabs.com/uploads' + req.path);
  }
});
app.use('/uploads', express.static(LocalUploader.getResolvedDir()));
const mongooseOptions = {
  bufferCommands: false,
  serverSelectionTimeoutMS: 15000,
  connectTimeoutMS: 15000,
  socketTimeoutMS: 45000,
  family: 4,
  readPreference: 'primary',
  retryWrites: true,
  tls: process.env.MONGO_TLS ? process.env.MONGO_TLS === 'true' : true,
  tlsAllowInvalidCertificates: true,
};

mongoose.set('runValidators', true);
mongoose.connect(process.env.MONGO_URI, mongooseOptions);


const adminpaths = [
  { pathUrl: '/', routeFile: './routes/admin/login' },
  { pathUrl: '/user', routeFile: './routes/admin/adminuser' },
  { pathUrl: '/location', routeFile: './routes/Location/location' },
  { pathUrl: '/role', routeFile: './routes/role/role' },
  { pathUrl: '/master', routeFile: './routes/admin/masters' },
  { pathUrl: '/publisher', routeFile: './routes/admin/publisher' },
  { pathUrl: '/package', routeFile: './routes/admin/package' },
  { pathUrl: '/purchase', routeFile: './routes/admin/purchase' },
];

adminpaths.forEach((path) => {
  app.use('/admin' + path.pathUrl, require(path.routeFile));
});

const publisherpaths = [
  { pathUrl: '/auth', routeFile: './routes/publisher/auth' },
  { pathUrl: '/package', routeFile: './routes/publisher/package' },
  { pathUrl: '/purchase', routeFile: './routes/publisher/purchase' },
];

publisherpaths.forEach((path) => {
  app.use('/publisher' + path.pathUrl, require(path.routeFile));
});
app.use(function (err, req, res, next) {
  console.error("Global Express Error Handler caught error:", err);
  if (req.xhr || (req.headers.accept && req.headers.accept.includes('json')) || req.path.startsWith('/admin') || req.path.startsWith('/user') || req.path.startsWith('/api')) {
    return res.status(err.status || 400).json({
      IsSuccess: false,
      Message: err.message || 'Something went wrong!',
      Error: err.message
    });
  }
  res.status(err.status || 500);
  res.send(`<!DOCTYPE html><html><head><title>Error</title></head><body><h1>${err.message || 'Server Error'}</h1><pre>${err.stack || ''}</pre></body></html>`);
});



module.exports = app;
