

INSERT INTO users (id, name, email, password, created_at)
VALUES (
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Test User',
    'test@example.com',
    '$2b$12$BB9xlHEwZMS/Mru.2ji5Z.vClhgWrvnIunpzR/sPH3Nr8p69TPmQi',
    NOW()
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO projects (id, name, description, owner_id, created_at)
VALUES (
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
    'TaskFlow Demo Project',
    'A demo project to showcase TaskFlow capabilities',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    NOW()
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO tasks (id, title, description, status, priority, project_id, assignee_id, due_date, created_at, updated_at)
VALUES
    (
        'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a31',
        'Design database schema',
        'Create ERD and define all tables with proper constraints',
        'done',
        'high',
        'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
        'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        '2026-04-15',
        NOW(),
        NOW()
    ),
    (
        'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a32',
        'Implement REST API',
        'Build all CRUD endpoints with authentication and authorization',
        'in_progress',
        'high',
        'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
        'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
        '2026-04-20',
        NOW(),
        NOW()
    ),
    (
        'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33',
        'Write integration tests',
        'Cover all endpoints with automated test cases',
        'todo',
        'medium',
        'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
        NULL,
        '2026-04-25',
        NOW(),
        NOW()
    )
ON CONFLICT (id) DO NOTHING;
