-- FA Research · visuales y respaldo privado (decisiones de Facundo del 15/12/2026).
-- ESCRITA, NO APLICADA. Aplicarla en producción requiere la autorización de Facundo: en modo
-- SOMBRA el agente no escribe en Supabase.
--
-- 1) Visuales: dos en una edición normal; uno solo con briefing.visualException completo (fuente
--    caída o atrasada, fecha, motivo y visual afectado); cero bloquea. Reemplaza la versión
--    aplicada en producción el 15/12 a las 08:47 ART (migración research_publish_ready_sin_minimo_graficos,
--    sin revisión ni aprobación), que había quitado todo mínimo.
-- 2) Respaldo privado (A7): la cola acepta, además de la Page de ChatGPT que usa Codex hasta el
--    relevo, un archivo privado de Google Drive con la versión exacta de la candidata revisada.

create or replace function research_internal.publish_ready(p_now timestamp with time zone default now())
 returns jsonb
 language plpgsql
 set search_path to ''
as $function$
declare
 today date := (p_now at time zone 'America/Argentina/Buenos_Aires')::date;
 q public.research_publication_queue%rowtype;
 d public.research_daily_editions%rowtype;
 expected_wheel date;
 n_charts int;
 exc jsonb;
 result text;
 message text;
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('amauta_research_publication'));
 if not exists(select 1 from public.research_market_calendar where session_date=today) then
   result:='calendar_missing';message:='Falta verificar el calendario de la fecha. No se publica.';
 elsif not (select trading_day from public.research_market_calendar where session_date=today) then
   return jsonb_build_object('outcome','non_business_day');
 elsif (p_now at time zone 'America/Argentina/Buenos_Aires')::time < time '08:45' then
   return jsonb_build_object('outcome','before_deadline');
 else
   select * into d from public.research_daily_editions where status='published' and (published_at at time zone 'America/Argentina/Buenos_Aires')::date=today order by published_at desc limit 1;
   if found then
     result:='already_published';message:='Se conserva la edición publicada; no se genera una segunda edición.';
   else
     select * into q from public.research_publication_queue where publication_date=today for update;
     if not found then
       result:='missing_ready_draft';message:='El proceso editorial aún no dejó un borrador verificado listo.';
     else
       select * into d from public.research_daily_editions where id=q.edition_id for update;
       select max(session_date) into expected_wheel from public.research_market_calendar where session_date<today and trading_day;
       n_charts := case when jsonb_typeof(d.charts)='array' then jsonb_array_length(d.charts) else 0 end;
       exc := d.briefing->'visualException';
       if d.status is distinct from 'draft' or q.state<>'ready' or q.ready_at>p_now or q.cutoff_at>p_now
         or expected_wheel is null or d.market_date<>expected_wheel
         or pg_catalog.md5(d.body) is distinct from q.body_md5 or pg_catalog.md5(d.sources::text) is distinct from q.sources_md5
         or pg_catalog.md5(d.charts::text) is distinct from q.charts_md5 or pg_catalog.md5(d.briefing::text) is distinct from q.briefing_md5
         or d.briefing is null or jsonb_array_length(d.sources)=0 or jsonb_typeof(d.charts) is distinct from 'array'
         or length(d.body)=0 then
         result:='blocked_validation';message:='El borrador no coincide con la revisión editorial, sus gráficos o la última rueda verificada.';
       elsif n_charts=0 or (n_charts=1 and not (
             coalesce(btrim(exc->>'fuente'),'')<>'' and coalesce(btrim(exc->>'fecha'),'')<>''
             and coalesce(btrim(exc->>'motivo'),'')<>'' and coalesce(btrim(exc->>'afectado'),'')<>'')) then
         result:='blocked_validation';message:='La edición tiene '||n_charts||' visual(es): el mínimo es dos, o uno con la excepción de fuente caída registrada. No se publica.';
       else
         insert into public.research_daily_revisions(edition_id,reason,snapshot) values(d.id,'Borrador verificado previo a publicación programada',to_jsonb(d));
         update public.research_daily_editions set status='published',published_at=p_now where id=d.id and status='draft';
         update public.research_publication_queue set state='published' where publication_date=today;
         result:='published';message:='Edición verificada publicada. Los antecedentes se conservan como respaldo interno.';
       end if;
     end if;
   end if;
 end if;
 insert into public.research_publication_runs(publication_date,checked_at,outcome,edition_id,detail)
 values(today,p_now,result,d.id,message)
 on conflict(publication_date) do update set checked_at=excluded.checked_at,outcome=excluded.outcome,edition_id=excluded.edition_id,detail=excluded.detail;
 return jsonb_build_object('outcome',result,'edition_id',d.id,'detail',message);
end $function$;

-- Respaldo privado: Page de ChatGPT (Codex, hasta el relevo) o archivo de Google Drive.
alter table public.research_publication_queue drop constraint if exists research_publication_queue_page_url_check;
alter table public.research_publication_queue add constraint research_publication_queue_page_url_check
  check (page_url ~ '^https://(chatgpt[.]com/space/page_|drive[.]google[.]com/file/d/[A-Za-z0-9_-]{20,})');
