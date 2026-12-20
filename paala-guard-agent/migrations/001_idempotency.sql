-- Required before using the agent. Review and back up first; index creation fails if duplicates exist.
alter table public.frost_predictions add column if not exists forecast_date date;
create unique index if not exists frost_predictions_farm_night on public.frost_predictions (farm_id, forecast_date);
create unique index if not exists weather_data_farm_hour on public.weather_data (farm_id, forecast_at, source);
