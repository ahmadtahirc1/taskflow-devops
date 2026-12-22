# TaskFlow - database image: official PostgreSQL plus our schema
FROM postgres:16-alpine
# Scripts in this folder run once, when the data volume is still empty
COPY init.sql /docker-entrypoint-initdb.d/init.sql
EXPOSE 5432
