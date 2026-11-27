SET @credential_setup_column_exists = (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'app_users'
      AND COLUMN_NAME = 'credential_setup_required'
);

SET @credential_setup_migration = IF(
    @credential_setup_column_exists > 0,
    'SELECT 1',
    'ALTER TABLE app_users ADD COLUMN credential_setup_required TINYINT(1) NOT NULL DEFAULT 0'
);

PREPARE credential_setup_statement FROM @credential_setup_migration;
EXECUTE credential_setup_statement;
DEALLOCATE PREPARE credential_setup_statement;
