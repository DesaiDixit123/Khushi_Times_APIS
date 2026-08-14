const express = require('express');
const router = express.Router();
const helper = require('../../utilities/helper');
const multer = require('../../utilities/multer.functions');

const registerCtrl = require('../../controllers/user/auth/register');
const loginCtrl = require('../../controllers/user/auth/login');
const getprofileCtrl = require('../../controllers/user/auth/getprofile');
const editprofileCtrl = require('../../controllers/user/auth/editprofile');
const changepasswordCtrl = require('../../controllers/user/auth/changepassword');

router.post('/register', registerCtrl.register);
router.post('/login', loginCtrl.login);
router.get('/getprofile', helper.authenticateToken, getprofileCtrl.getprofile);
router.post('/getprofile', helper.authenticateToken, getprofileCtrl.getprofile);
router.post('/editprofile', helper.authenticateToken, multer.memoryUpload.single('profilePic'), editprofileCtrl.editprofile);
router.post('/changepassword', helper.authenticateToken, changepasswordCtrl.changepassword);

module.exports = router;
