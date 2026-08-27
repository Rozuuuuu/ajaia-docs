CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL
);

CREATE TABLE documents (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL DEFAULT 'Untitled Document',
    content TEXT DEFAULT '',
    owner_id INTEGER NOT NULL REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- `role` carries the stretch goal: sharing grants either read-only or edit
-- access. The CHECK keeps the database, not just the application, the authority
-- on which roles exist.
CREATE TABLE document_shares (
    id SERIAL PRIMARY KEY,
    document_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    shared_with_user_id INTEGER NOT NULL REFERENCES users(id),
    role VARCHAR(10) NOT NULL DEFAULT 'editor' CHECK (role IN ('viewer', 'editor')),
    shared_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(document_id, shared_with_user_id)
);

INSERT INTO users (email, name) VALUES
('alice@test.com', 'Alice'),
('bob@test.com', 'Bob'),
('carol@test.com', 'Carol');
