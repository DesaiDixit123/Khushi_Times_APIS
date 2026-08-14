
const enums = {
    LIVE_STREAM_STATUS: {
        ACTIVE: 'active',
        PAUSED: 'paused',
        ENDED: 'ended'
    },
    
    MODERATION_ACTIONS: {
        PAUSE: 'pause',
        RESUME: 'resume',
        END_STREAM: 'end_stream',
        MUTE_VIEWER: 'mute_viewer',
        UNMUTE_VIEWER: 'unmute_viewer',
        BLOCK_VIEWER: 'block_viewer'
    },
    
    REPORT_REASONS: {
        SPAM: 'spam',
        ABUSE: 'abuse',
        INAPPROPRIATE: 'inappropriate',
        HARASSMENT: 'harassment',
        OTHER: 'other'
    },
    
    TEMPLATE_TYPES: {
        STARTED: 'started',
        ENDED: 'ended'
    },
    
    JOURNEY_STATUS: {
        NOT_STARTED: 'NOT_STARTED',
        STARTED: 'STARTED',
        STOPPED: 'STOPPED',
        COMPLETED: 'COMPLETED'
    },
    
    YATRA_TYPES: {
        OFFICIAL: 'official',
        CUSTOM: 'custom'
    },
    
    RELATION_STATUS: {
        PENDING: 'pending',
        ACCEPTED: 'accepted',
        REJECTED: 'rejected'
    },
    
    CHAT_TYPES: {
        PERSONAL: 'personal',
        GROUP: 'group'
    },
    
    CHAT_MESSAGE_STATUS: {
        SENDING: 'sending',
        SENT: 'sent',
        DELIVERED: 'delivered',
        READ: 'read'
    }
};

module.exports = enums;
