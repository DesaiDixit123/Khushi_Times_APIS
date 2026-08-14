const express = require('express');
const router = express.Router();
const helper = require('../../utilities/helper');
const multer = require('../../utilities/multer.functions');

const saveCtrl = require('../../controllers/admins/publisher/save');
const getoneCtrl = require('../../controllers/admins/publisher/getone');
const listPaginatedCtrl = require('../../controllers/admins/publisher/listwithpagination');
const listWithoutPaginatedCtrl = require('../../controllers/admins/publisher/listwithoutpagination');
const approveCtrl = require('../../controllers/admins/publisher/approve');
const rejectCtrl = require('../../controllers/admins/publisher/reject');
const changeStatusCtrl = require('../../controllers/admins/publisher/changestatus');
const deleteCtrl = require('../../controllers/admins/publisher/delete');

router.post('/save', helper.authenticateToken, multer.memoryUpload.single('publisherLogo'), saveCtrl.save);
router.post('/getone', helper.authenticateToken, getoneCtrl.getone);
router.post('/listwithpagination', helper.authenticateToken, listPaginatedCtrl.listwithpagination);
router.post('/listwithoutpagination', helper.authenticateToken, listWithoutPaginatedCtrl.listwithoutpagination);
router.post('/approve', helper.authenticateToken, approveCtrl.approve);
router.post('/reject', helper.authenticateToken, rejectCtrl.reject);
router.post('/change', helper.authenticateToken, changeStatusCtrl.changestatus);
router.post('/delete', helper.authenticateToken, deleteCtrl.delete);

module.exports = router;
