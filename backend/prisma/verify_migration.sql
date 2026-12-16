-- MeoDesk: read-only smoke verification AFTER migration, on development only.
WITH expected(name) AS (SELECT unnest(ARRAY[
    'app_users',
    'students',
    'student_access',
    'invitations',
    'classes',
    'pricing_terms',
    'enrollments',
    'recurring_schedules',
    'tutor_availability_slots',
    'lesson_sessions',
    'lesson_participants',
    'prepaid_session_ledger',
    'bills',
    'bill_items',
    'bill_adjustments',
    'payments',
    'conversations',
    'conversation_members',
    'messages',
    'message_attachments',
    'notification_outbox',
    'notifications'
]))
SELECT e.name AS table_name,
       c.oid IS NOT NULL AS exists_in_public,
       COALESCE(c.relrowsecurity, false) AS rls_enabled,
       CASE WHEN c.oid IS NOT NULL THEN
         NOT (has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE')
           OR has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE'))
       ELSE false END AS browser_crud_blocked
FROM expected e
LEFT JOIN pg_namespace n ON n.nspname = 'public'
LEFT JOIN pg_class c ON c.relnamespace = n.oid AND c.relname = e.name AND c.relkind = 'r'
ORDER BY e.name;

SELECT conname, pg_get_constraintdef(oid) AS definition
FROM pg_constraint WHERE connamespace = 'public'::regnamespace
AND (contype = 'x' OR conname = 'app_users_auth_user_fkey') ORDER BY conname;

SELECT indexname, indexdef FROM pg_indexes WHERE schemaname = 'public'
AND indexname IN ('student_access_one_self','conversations_one_class',
 'bill_items_one_active_session','bill_items_one_active_month',
 'bill_items_one_active_course','bill_items_one_active_workshop','prepaid_one_reversal')
ORDER BY indexname;
