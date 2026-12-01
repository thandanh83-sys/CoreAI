\getenv runtime_password OPENMIND_DB_RUNTIME_PASSWORD
CREATE ROLE openmind_runtime LOGIN PASSWORD :'runtime_password';
GRANT CONNECT ON DATABASE openmind TO openmind_runtime;
