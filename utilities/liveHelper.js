const redisClient = require('../repositories/group_chat/redis.index');
const liveRepository = require('../repositories/group_chat/live.repository');
const mongoConnection = require('./connections');
const responseManager = require('./response.manager');
const constants = require('./constants');


const checkLiveCommentRateLimit = async (req, res, next) => {
    try {
        const userId = req.token.userId;
        const result = await redisClient.checkRateLimit(`comment:${userId}`, 20, 60);

        if (!result.allowed) {
            return responseManager.badrequest({ message: 'Rate Limit Exceeded: You can only post 20 comments per minute.' }, res);
        }

        next();
    } catch (err) {
        next(err);
    }
};


const isNotMutedInStream = async (req, res, next) => {
    try {
        const userId = req.token.userId;
        const sessionId = req.body.sessionId;

        if (!sessionId) {
            return responseManager.badrequest({ message: 'Validation Error: sessionId is required.' }, res);
        }

        const db = mongoConnection.useDb(constants.DEFAULT_DB);
        const session = await liveRepository.getSessionById(db, sessionId);

        if (!session) {
            return responseManager.badrequest({ message: 'Not Found: Live session not found.' }, res);
        }

        
        const isMuted = await redisClient.isUserMuted(session.roomId, userId);
        if (isMuted) {
            return responseManager.badrequest({ message: 'Forbidden: Your commenting privileges are temporarily suspended.' }, res);
        }

        next();
    } catch (err) {
        next(err);
    }
};

module.exports = {
    checkLiveCommentRateLimit,
    isNotMutedInStream
};
