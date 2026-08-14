const express = require('express');
const router = express.Router();
const helper = require('../../utilities/helper');
const multer = require('../../utilities/multer.functions');

const registerCtrl = require('../../controllers/publisher/auth/register');
const loginCtrl = require('../../controllers/publisher/auth/login');
const getprofileCtrl = require('../../controllers/publisher/auth/getprofile');
const editprofileCtrl = require('../../controllers/publisher/auth/editprofile');
const changepasswordCtrl = require('../../controllers/publisher/auth/changepassword');

router.post('/register', multer.memoryUpload.single('publisherLogo'), registerCtrl.register);
router.post('/login', loginCtrl.login);
router.get('/getprofile', helper.authenticateToken, getprofileCtrl.getprofile);
router.post('/editprofile', helper.authenticateToken, multer.memoryUpload.single('publisherLogo'), editprofileCtrl.editprofile);
router.post('/changepassword', helper.authenticateToken, changepasswordCtrl.changepassword);

module.exports = router;
