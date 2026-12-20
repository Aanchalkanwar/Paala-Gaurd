-- Private bucket for advisory audio. The backend returns time-limited signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('voice-advisories', 'voice-advisories', false, 5242880, array['audio/mpeg'])
on conflict (id) do nothing;
