-- Calendario de rueda: nota para marcar filas provisorias (por ejemplo, cargadas con
-- feriados nacionales antes de que BYMA publique su calendario anual).
alter table public.research_market_calendar add column if not exists note text;

-- Cronograma de licitaciones del Tesoro (Secretaría de Finanzas). Una fila por licitación,
-- con su llamado y su liquidación. No reemplaza al calendario de rueda: el publicador no
-- lo lee; lo usan las corridas para la agenda.
create table if not exists public.research_treasury_auctions (
 auction_date date primary key,
 call_date date not null,
 settlement_date date not null,
 -- 'cronograma': fecha prevista en el cronograma anual. 'llamado': ya salió el llamado
 -- oficial de esa licitación (se pasa a este estado con su enlace en source_url).
 status text not null default 'cronograma' check (status in ('cronograma','llamado')),
 source_note text not null,
 source_url text check (source_url is null or source_url ~ '^https://'),
 recorded_at timestamptz not null default now(),
 check (call_date < auction_date and auction_date < settlement_date)
);
alter table public.research_treasury_auctions enable row level security;
revoke all on public.research_treasury_auctions from anon,authenticated;
