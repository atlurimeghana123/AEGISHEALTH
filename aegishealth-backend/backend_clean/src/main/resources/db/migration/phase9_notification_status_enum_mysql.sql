-- Back up the database before applying. Align the notification status enum
-- with NotificationStatus and preserve legacy PENDING rows as queued work.
ALTER TABLE notifications
    MODIFY COLUMN status ENUM(
        'SENT',
        'FAILED',
        'SKIPPED',
        'PENDING',
        'QUEUED',
        'PROCESSING',
        'ACCEPTED',
        'DELIVERED',
        'COMPLETED',
        'NO_ANSWER',
        'BUSY',
        'SIMULATED'
    ) NOT NULL;

UPDATE notifications
SET status = 'QUEUED'
WHERE status = 'PENDING';

ALTER TABLE notifications
    MODIFY COLUMN status ENUM(
        'QUEUED',
        'PROCESSING',
        'SENT',
        'ACCEPTED',
        'DELIVERED',
        'COMPLETED',
        'NO_ANSWER',
        'BUSY',
        'SIMULATED',
        'FAILED',
        'SKIPPED'
    ) NOT NULL;
