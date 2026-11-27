-- READ-ONLY PREFLIGHT followed by separately gated repair statements.
-- Target schema: caresync. This file does not run migrations or change data.
--
-- Run the preflight SELECT statements first in MySQL Workbench. Do not select
-- and execute the whole file. Review every result; execute a DDL statement
-- below separately only if its preconditions pass and that object is missing.
-- Take a verified backup before any DDL. MySQL DDL may implicitly commit.

-- PREFLIGHT 1: PASS only when caresync is selected; NULL means no schema selected.
SELECT
    DATABASE() AS selected_database,
    CASE
        WHEN DATABASE() IS NULL THEN 'STOP: no database is selected'
        WHEN DATABASE() <> 'caresync' THEN 'STOP: select caresync'
        ELSE 'PASS: caresync is selected'
    END AS schema_check;

-- PREFLIGHT 2: all three required tables must exist and use InnoDB.
SELECT
    required.table_name,
    tables.engine,
    CASE
        WHEN tables.table_name IS NULL THEN 'MISSING'
        WHEN tables.engine <> 'InnoDB' THEN 'WRONG ENGINE'
        ELSE 'OK'
    END AS result
FROM (
    SELECT 'doctor_profiles' AS table_name
    UNION ALL SELECT 'doctor_daily_email_deliveries'
    UNION ALL SELECT 'doctor_daily_email_runs'
) AS required
LEFT JOIN information_schema.tables AS tables
  ON tables.table_schema = 'caresync'
 AND tables.table_name = required.table_name
ORDER BY required.table_name;

-- PREFLIGHT 3: expected FK/index/Phase 7 column definitions.
-- Every row must return OK before proceeding.
SELECT
    expected.table_name,
    expected.column_name,
    expected.expected_type,
    expected.expected_nullable,
    columns_info.column_type AS actual_type,
    columns_info.is_nullable AS actual_nullable,
    CASE
        WHEN columns_info.column_name IS NULL THEN 'MISSING'
        WHEN columns_info.data_type <> expected.expected_data_type THEN 'WRONG TYPE'
        WHEN expected.expected_length IS NOT NULL
             AND columns_info.character_maximum_length <> expected.expected_length THEN 'WRONG LENGTH'
        WHEN columns_info.is_nullable <> expected.expected_nullable THEN 'WRONG NULLABILITY'
        ELSE 'OK'
    END AS result
FROM (
    SELECT 'doctor_profiles' AS table_name, 'hospital_id' AS column_name,
           'varchar(50)' AS expected_type, 'varchar' AS expected_data_type,
           50 AS expected_length, 'NO' AS expected_nullable
    UNION ALL SELECT 'doctor_profiles', 'doctor_id', 'varchar(100)', 'varchar', 100, 'NO'
    UNION ALL SELECT 'doctor_daily_email_deliveries', 'hospital_id', 'varchar(50)', 'varchar', 50, 'NO'
    UNION ALL SELECT 'doctor_daily_email_deliveries', 'doctor_id', 'varchar(100)', 'varchar', 100, 'NO'
    UNION ALL SELECT 'doctor_daily_email_deliveries', 'appointment_date', 'date', 'date', NULL, 'NO'
    UNION ALL SELECT 'doctor_daily_email_deliveries', 'status', 'varchar(20)', 'varchar', 20, 'NO'
    UNION ALL SELECT 'doctor_daily_email_deliveries', 'next_attempt_at', 'datetime NULL', 'datetime', NULL, 'YES'
    UNION ALL SELECT 'doctor_daily_email_deliveries', 'lease_expires_at', 'datetime NULL', 'datetime', NULL, 'YES'
    UNION ALL SELECT 'doctor_daily_email_runs', 'lease_token', 'varchar(36) NULL', 'varchar', 36, 'YES'
    UNION ALL SELECT 'doctor_daily_email_runs', 'lease_expires_at', 'datetime NULL', 'datetime', NULL, 'YES'
) AS expected
LEFT JOIN information_schema.columns AS columns_info
  ON columns_info.table_schema = 'caresync'
 AND columns_info.table_name = expected.table_name
 AND columns_info.column_name = expected.column_name
ORDER BY expected.table_name, expected.column_name;

-- PREFLIGHT 4: the doctor profile composite key must have a full UNIQUE index
-- with exactly hospital_id then doctor_id (as required by the Phase 5 FK).
SELECT
    index_name,
    non_unique,
    GROUP_CONCAT(
        CONCAT(seq_in_index, ':', column_name,
               IF(sub_part IS NULL, '', CONCAT('(prefix ', sub_part, ')')))
        ORDER BY seq_in_index SEPARATOR ', '
    ) AS indexed_columns,
    CASE
        WHEN non_unique = 0
         AND COUNT(*) = 2
         AND SUM(seq_in_index = 1 AND column_name = 'hospital_id' AND sub_part IS NULL) = 1
         AND SUM(seq_in_index = 2 AND column_name = 'doctor_id' AND sub_part IS NULL) = 1
        THEN 'VALID PARENT UNIQUE KEY'
        ELSE 'OTHER INDEX'
    END AS result
FROM information_schema.statistics
WHERE table_schema = 'caresync'
  AND table_name = 'doctor_profiles'
GROUP BY index_name, non_unique
ORDER BY index_name;

-- PREFLIGHT 5: parent/child key character sets and collations must match.
SELECT
    parent_column.column_name,
    parent_column.character_set_name AS parent_charset,
    child_column.character_set_name AS child_charset,
    parent_column.collation_name AS parent_collation,
    child_column.collation_name AS child_collation,
    CASE
        WHEN parent_column.character_set_name <=> child_column.character_set_name
         AND parent_column.collation_name <=> child_column.collation_name
        THEN 'OK'
        ELSE 'MISMATCH: stop before adding FK'
    END AS result
FROM information_schema.columns AS parent_column
JOIN information_schema.columns AS child_column
  ON child_column.table_schema = 'caresync'
 AND child_column.table_name = 'doctor_daily_email_deliveries'
 AND child_column.column_name = parent_column.column_name
WHERE parent_column.table_schema = 'caresync'
  AND parent_column.table_name = 'doctor_profiles'
  AND parent_column.column_name IN ('hospital_id', 'doctor_id')
ORDER BY parent_column.column_name;

-- PREFLIGHT 6: all counts below must be zero before adding the foreign key.
SELECT 'NULL FK/date values' AS check_name, COUNT(*) AS issue_count
FROM caresync.doctor_daily_email_deliveries
WHERE hospital_id IS NULL OR doctor_id IS NULL OR appointment_date IS NULL
UNION ALL
SELECT 'Orphan delivery rows', COUNT(*)
FROM caresync.doctor_daily_email_deliveries AS delivery
WHERE NOT EXISTS (
    SELECT 1
    FROM caresync.doctor_profiles AS profile
    WHERE profile.hospital_id = delivery.hospital_id
      AND profile.doctor_id = delivery.doctor_id
)
UNION ALL
SELECT 'Duplicate doctor profile keys', COUNT(*)
FROM (
    SELECT hospital_id, doctor_id
    FROM caresync.doctor_profiles
    GROUP BY hospital_id, doctor_id
    HAVING COUNT(*) > 1
) AS duplicate_profiles
UNION ALL
SELECT 'Duplicate delivery keys', COUNT(*)
FROM (
    SELECT hospital_id, doctor_id, appointment_date
    FROM caresync.doctor_daily_email_deliveries
    GROUP BY hospital_id, doctor_id, appointment_date
    HAVING COUNT(*) > 1
) AS duplicate_deliveries;

-- PREFLIGHT 7: inspect every current delivery index. A matching leading
-- three-column sequence is equivalent even if its name or trailing columns
-- differ; do not add another equivalent index.
SELECT
    index_name,
    non_unique,
    index_type,
    GROUP_CONCAT(
        CONCAT(seq_in_index, ':', column_name,
               IF(sub_part IS NULL, '', CONCAT('(prefix ', sub_part, ')')))
        ORDER BY seq_in_index SEPARATOR ', '
    ) AS indexed_columns
FROM information_schema.statistics
WHERE table_schema = 'caresync'
  AND table_name = 'doctor_daily_email_deliveries'
GROUP BY index_name, non_unique, index_type
ORDER BY index_name;

SELECT
    'idx_daily_email_retry equivalent' AS check_name,
    COUNT(*) > 0 AS equivalent_exists
FROM (
    SELECT index_name
    FROM information_schema.statistics
    WHERE table_schema = 'caresync'
      AND table_name = 'doctor_daily_email_deliveries'
      AND index_type = 'BTREE'
      AND seq_in_index <= 3
    GROUP BY index_name
    HAVING COUNT(*) = 3
       AND SUM(seq_in_index = 1 AND column_name = 'appointment_date' AND sub_part IS NULL) = 1
       AND SUM(seq_in_index = 2 AND column_name = 'status' AND sub_part IS NULL) = 1
       AND SUM(seq_in_index = 3 AND column_name = 'next_attempt_at' AND sub_part IS NULL) = 1
) AS equivalent_retry_indexes
UNION ALL
SELECT
    'idx_daily_email_lease equivalent',
    COUNT(*) > 0
FROM (
    SELECT index_name
    FROM information_schema.statistics
    WHERE table_schema = 'caresync'
      AND table_name = 'doctor_daily_email_deliveries'
      AND index_type = 'BTREE'
      AND seq_in_index <= 3
    GROUP BY index_name
    HAVING COUNT(*) = 3
       AND SUM(seq_in_index = 1 AND column_name = 'appointment_date' AND sub_part IS NULL) = 1
       AND SUM(seq_in_index = 2 AND column_name = 'status' AND sub_part IS NULL) = 1
       AND SUM(seq_in_index = 3 AND column_name = 'lease_expires_at' AND sub_part IS NULL) = 1
) AS equivalent_lease_indexes;

-- PREFLIGHT 8: inspect existing foreign keys on either delivery key column.
SELECT
    constraint_name,
    table_name,
    column_name,
    ordinal_position,
    referenced_table_schema,
    referenced_table_name,
    referenced_column_name
FROM information_schema.key_column_usage
WHERE constraint_schema = 'caresync'
  AND table_name = 'doctor_daily_email_deliveries'
  AND (
      referenced_table_name IS NOT NULL
      OR constraint_name = 'fk_daily_email_doctor_profile'
  )
ORDER BY constraint_name, ordinal_position;

-- PREFLIGHT 9: exact equivalent FK count is always shown (0 means absent).
-- Review any related FK count greater than the equivalent FK count manually.
SELECT
    (
        SELECT COUNT(*)
        FROM (
            SELECT constraint_name
            FROM information_schema.key_column_usage
            WHERE constraint_schema = 'caresync'
              AND table_name = 'doctor_daily_email_deliveries'
              AND referenced_table_schema = 'caresync'
              AND referenced_table_name = 'doctor_profiles'
            GROUP BY constraint_name
            HAVING COUNT(*) = 2
               AND SUM(ordinal_position = 1
                   AND column_name = 'hospital_id'
                   AND referenced_column_name = 'hospital_id') = 1
               AND SUM(ordinal_position = 2
                   AND column_name = 'doctor_id'
                   AND referenced_column_name = 'doctor_id') = 1
        ) AS exact_equivalent_fks
    ) AS exact_equivalent_fk_count,
    (
        SELECT COUNT(DISTINCT constraint_name)
        FROM information_schema.key_column_usage
        WHERE constraint_schema = 'caresync'
          AND table_name = 'doctor_daily_email_deliveries'
          AND referenced_table_name IS NOT NULL
          AND column_name IN ('hospital_id', 'doctor_id')
    ) AS related_fk_count;

-- PREFLIGHT 10: detect name collisions where a requested index/constraint
-- already exists but its definition may not be equivalent.
SELECT
    'index' AS object_type,
    index_name AS object_name,
    table_name
FROM information_schema.statistics
WHERE table_schema = 'caresync'
  AND table_name = 'doctor_daily_email_deliveries'
  AND index_name IN ('idx_daily_email_retry', 'idx_daily_email_lease')
UNION ALL
SELECT
    constraint_type,
    constraint_name,
    table_name
FROM information_schema.table_constraints
WHERE constraint_schema = 'caresync'
  AND table_name = 'doctor_daily_email_deliveries'
  AND constraint_name = 'fk_daily_email_doctor_profile';

-- DDL SECTION — database-modifying statements; intentionally commented out.
-- Run each applicable statement separately only after reviewing all preflight
-- results and taking a backup. Never run one if an equivalent object exists.
-- Stop if any required column/table is missing, any engine/type/key mismatch
-- exists, any null/orphan/duplicate count is nonzero, or any conflicting
-- index/foreign key is reported.

-- DDL 1: run only when no equivalent retry index exists and the requested name
-- is unused.
-- ALTER TABLE caresync.doctor_daily_email_deliveries
--     ADD INDEX idx_daily_email_retry (appointment_date, status, next_attempt_at);

-- DDL 2: run only when no equivalent lease index exists and the requested name
-- is unused.
-- ALTER TABLE caresync.doctor_daily_email_deliveries
--     ADD INDEX idx_daily_email_lease (appointment_date, status, lease_expires_at);

-- DDL 3: run only when no equivalent FK exists, no conflicting FK/name exists,
-- the parent unique key is valid, and all null/orphan/duplicate checks are clear.
-- ALTER TABLE caresync.doctor_daily_email_deliveries
--     ADD CONSTRAINT fk_daily_email_doctor_profile
--     FOREIGN KEY (hospital_id, doctor_id)
--     REFERENCES caresync.doctor_profiles (hospital_id, doctor_id);
