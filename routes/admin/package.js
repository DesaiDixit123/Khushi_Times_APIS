const express = require('express');
const router = express.Router();
const helper = require('../../utilities/helper');

const saveCtrl = require('../../controllers/admins/package/save');
const getoneCtrl = require('../../controllers/admins/package/getone');
const listPaginatedCtrl = require('../../controllers/admins/package/listwithpagination');
const listWithoutPaginatedCtrl = require('../../controllers/admins/package/listwithoutpagination');
const changeStatusCtrl = require('../../controllers/admins/package/changestatus');
const deleteCtrl = require('../../controllers/admins/package/delete');

router.post('/save', helper.authenticateToken, saveCtrl.save);
router.post('/getone', helper.authenticateToken, getoneCtrl.getone);
router.post('/listwithpagination', helper.authenticateToken, listPaginatedCtrl.listwithpagination);
router.post('/listwithoutpagination', helper.authenticateToken, listWithoutPaginatedCtrl.listwithoutpagination);
router.post('/change', helper.authenticateToken, changeStatusCtrl.changestatus);
router.post('/delete', helper.authenticateToken, deleteCtrl.delete);

module.exports = router;
