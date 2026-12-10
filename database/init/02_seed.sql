-- EduMind AI minimal seed data for demonstration and environment validation.

INSERT INTO rooms (name, building, capacity, has_camera, equipment)
VALUES
    ('Amphi A', 'Bâtiment Sciences', 120, TRUE, '["projecteur", "caméra"]'::jsonb),
    ('Salle 101', 'Bâtiment Sciences', 30, TRUE, '["projecteur"]'::jsonb),
    ('Salle 102', 'Bâtiment Sciences', 30, TRUE, '["projecteur"]'::jsonb),
    ('Salle 201', 'Bâtiment Lettres', 25, FALSE, '[]'::jsonb)
ON CONFLICT DO NOTHING;

INSERT INTO students (student_id, first_name, last_name, group_code)
VALUES
    ('E001', 'Alice', 'Durand', 'G1'),
    ('E002', 'Bob', 'Martin', 'G1'),
    ('E003', 'Chloé', 'Lefebvre', 'G2')
ON CONFLICT (student_id) DO NOTHING;
