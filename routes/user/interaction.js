const express = require('express');
const router = express.Router();
const helper = require('../../utilities/helper');

const likeCtrl = require('../../controllers/user/interaction/like/like');
const unlikeCtrl = require('../../controllers/user/interaction/like/unlike');
const commentAddCtrl = require('../../controllers/user/interaction/comment/add');
const commentListPaginatedCtrl = require('../../controllers/user/interaction/comment/listwithpagination');
const commentListWithoutPaginatedCtrl = require('../../controllers/user/interaction/comment/listwithoutpagination');
const commentDeleteCtrl = require('../../controllers/user/interaction/comment/delete');
const shareRecordCtrl = require('../../controllers/user/interaction/share/record');
const saveCtrl = require('../../controllers/user/interaction/save/save');
const unsaveCtrl = require('../../controllers/user/interaction/save/unsave');
const saveListPaginatedCtrl = require('../../controllers/user/interaction/save/listwithpagination');

router.post('/like/like', helper.authenticateToken, likeCtrl.like);
router.post('/like/unlike', helper.authenticateToken, unlikeCtrl.unlike);

router.post('/comment/add', helper.authenticateToken, commentAddCtrl.add);
router.post('/comment/listwithpagination', commentListPaginatedCtrl.listwithpagination);
router.post('/comment/listwithoutpagination', commentListWithoutPaginatedCtrl.listwithoutpagination);
router.post('/comment/delete', helper.authenticateToken, commentDeleteCtrl.delete);

router.post('/share/record', helper.optionalAuthenticateToken, shareRecordCtrl.record);

router.post('/save/save', helper.authenticateToken, saveCtrl.save);
router.post('/save/unsave', helper.authenticateToken, unsaveCtrl.unsave);
router.post('/save/listwithpagination', helper.authenticateToken, saveListPaginatedCtrl.listwithpagination);

module.exports = router;
