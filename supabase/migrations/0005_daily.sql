-- Document expiry reminders, every morning.
create extension if not exists pg_cron;
select cron.schedule('traderverb-daily', '0 7 * * *', 'select traderverb.daily()');
