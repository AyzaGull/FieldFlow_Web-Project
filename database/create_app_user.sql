-- Creates the least-privilege MySQL account the API uses (matches appsettings.json).
-- Run as root AFTER schema.sql:   mysql -u root -p < database/create_app_user.sql
-- CHANGE THE PASSWORD for anything other than your own laptop, and then set ConnectionStrings__Default accordingly.
CREATE USER IF NOT EXISTS 'fieldflow_app'@'localhost' IDENTIFIED BY 'fieldflow_pass';
GRANT SELECT, INSERT, UPDATE, DELETE ON fieldflow.* TO 'fieldflow_app'@'localhost';
FLUSH PRIVILEGES;
