CREATE TABLE gates (
    position smallint PRIMARY KEY,
    name     text NOT NULL UNIQUE,
    question text NOT NULL
);

INSERT INTO gates (position, name, question) VALUES
    (1, 'Scope', 'Are we building the right thing?'),
    (2, 'Architecture', 'Can we live with this decision for years?'),
    (3, 'Security and data', 'Who can see what, and what happens if it leaks?'),
    (4, 'Production', 'Is it ready, and can we roll it back?');
