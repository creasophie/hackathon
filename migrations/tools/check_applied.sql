-- Run this FIRST in the Neon SQL editor of the ORIGINAL database. It only reads.
-- It shows which of the new database changes are already there.
select
  exists (select 1 from information_schema.columns where table_name='users' and column_name='show_name')            as "0002 users.show_name",
  exists (select 1 from information_schema.tables  where table_name='join_requests')                                 as "0002 join_requests table",
  exists (select 1 from information_schema.columns where table_name='themes' and column_name='credit_name')          as "0004 themes.credit_name",
  exists (select 1 from information_schema.columns where table_name='users' and column_name='attending_hackathon')   as "0005 users.attending_hackathon";
-- true = already there, false = will be added by 1-apply.sql
