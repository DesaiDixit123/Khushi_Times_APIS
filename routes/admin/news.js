const express = require('express');
const router = express.Router();
const helper = require('../../utilities/helper');

const listPaginatedCtrl = require('../../controllers/admins/news/listwithpagination');
const listWithoutPaginatedCtrl = require('../../controllers/admins/news/listwithoutpagination');
const getoneCtrl = require('../../controllers/admins/news/getone');
const approveCtrl = require('../../controllers/admins/news/approve');
const rejectCtrl = require('../../controllers/admins/news/reject');
const changeStatusCtrl = require('../../controllers/admins/news/changestatus');
const deleteCtrl = require('../../controllers/admins/news/delete');
const saveCtrl = require('../../controllers/admins/news/save');

router.post('/listwithpagination', helper.authenticateToken, listPaginatedCtrl.listwithpagination);
router.post('/listwithoutpagination', helper.authenticateToken, listWithoutPaginatedCtrl.listwithoutpagination);
router.post('/getone', helper.authenticateToken, getoneCtrl.getone);
router.post('/save', helper.authenticateToken, saveCtrl.save);
router.post('/approve', helper.authenticateToken, approveCtrl.approve);
router.post('/reject', helper.authenticateToken, rejectCtrl.reject);
router.post('/change', helper.authenticateToken, changeStatusCtrl.changestatus);
router.post('/delete', helper.authenticateToken, deleteCtrl.delete);

module.exports = router;

