-- SPEC 06 — Leaderboard y catálogo de juegos en Supabase

create table public.games (
  id         text primary key,
  title      text not null,
  short      text not null,
  long       text not null,
  cat        text not null check (cat in ('ARCADE','PUZZLE','SHOOTER','VERSUS')),
  cover      text not null,
  color      text not null check (color in ('cyan','magenta','yellow','green')),
  plays      text not null default '0',
  playable   boolean not null default false,
  sort_order integer not null unique
);

create table public.scores (
  id          bigint generated always as identity primary key,
  game_id     text not null references public.games (id),
  player_name text not null check (char_length(btrim(player_name)) between 1 and 10),
  user_id     uuid references auth.users (id) on delete set null, -- opcional; hoy siempre null
  score       integer not null check (score >= 0),
  created_at  timestamptz not null default now()
);

create index scores_game_score_idx on public.scores (game_id, score desc);
create index scores_score_idx on public.scores (score desc);

create view public.games_with_best with (security_invoker = true) as
select g.*, coalesce(max(s.score), 0) as best
from public.games g
left join public.scores s on s.game_id = g.id
group by g.id;

-- Grants: se quitan los privilegios por defecto y se concede solo lo necesario
revoke all on public.games, public.scores, public.games_with_best from anon, authenticated;

grant select on public.games, public.scores, public.games_with_best to anon, authenticated;
grant insert (game_id, player_name, score, user_id) on public.scores to anon, authenticated;

-- RLS: sin políticas de update/delete, ni de insert en games
alter table public.games enable row level security;
alter table public.scores enable row level security;

create policy "games: lectura pública"
  on public.games for select
  to anon, authenticated
  using (true);

create policy "scores: lectura pública"
  on public.scores for select
  to anon, authenticated
  using (true);

create policy "scores: insert solo en juegos reales y sin usuario"
  on public.scores for insert
  to anon, authenticated
  with check (
    user_id is null
    and exists (
      select 1 from public.games g
      where g.id = scores.game_id and g.playable
    )
  );

-- Seed: los 9 juegos del catálogo, en su orden actual
insert into public.games
  (id, title, short, long, cat, cover, color, plays, playable, sort_order)
values
  ('bloque-buster', 'BLOQUE BUSTER',
   'Rebota la pelota y destruye muros de neón.',
   'Pilota una nave-paleta y rebota un núcleo de plasma para pulverizar muros de bloques cromáticos. Cada nivel reorganiza la grilla en patrones imposibles. ¿Hasta dónde llegará tu racha?',
   'ARCADE', 'cover-bricks', 'cyan', '12.4K', false, 1),
  ('caida', 'CAÍDA',
   'Encaja las piezas antes de que el techo te aplaste.',
   'Piezas geométricas descienden desde la oscuridad. Rótalas, encástralas y limpia líneas para sobrevivir. La velocidad aumenta sin piedad cada 10 líneas.',
   'PUZZLE', 'cover-tetro', 'magenta', '31.8K', false, 2),
  ('serpentina', 'SERPENTINA',
   'Crece sin morder tu propia cola.',
   'Una serpiente de luz recorre la grilla buscando núcleos magenta. Cada bocado la alarga y la hace más veloz. Un movimiento en falso y se devora a sí misma.',
   'ARCADE', 'cover-snake', 'green', '9.1K', false, 3),
  ('gloton', 'GLOTÓN',
   'Devora puntos y escapa de los fantasmas.',
   'Un círculo glotón patrulla un laberinto coleccionando puntos luminosos. Cuatro espectros lo persiguen, pero cada cierto tiempo aparece una píldora que invierte los papeles.',
   'ARCADE', 'cover-glot', 'yellow', '27.2K', false, 4),
  ('invasores', 'INVASORES',
   'Defiende el planeta de filas alienígenas.',
   'Olas de pixeles hostiles descienden formación tras formación. Mueve tu cañón en horizontal y abre fuego con precisión, antes de que toquen la superficie.',
   'SHOOTER', 'cover-invaders', 'green', '18.0K', false, 5),
  ('rocas', 'ROCAS',
   'Pulveriza asteroides en gravedad cero.',
   'Tu nave triangular flota en vacío absoluto. Dispara y rota para dividir rocas en fragmentos cada vez más pequeños. Cuidado con los OVNIs en el horizonte.',
   'SHOOTER', 'cover-rocas', 'yellow', '15.6K', false, 6),
  ('ranaria', 'RANARIA',
   'Cruza la autopista de pixeles.',
   'Salta entre carriles de coches a toda velocidad y troncos a la deriva en el río. Llega a los nenúfares antes de que se acabe el tiempo.',
   'ARCADE', 'cover-rana', 'green', '6.4K', false, 7),
  ('duelo-pixel', 'DUELO PIXEL',
   'Dos paletas. Una pelota. Reflejos máximos.',
   'El duelo más puro: dos paletas verticales se enfrentan por rebotar una pelota luminosa. Modo solitario contra la CPU o partida local a dos jugadores.',
   'VERSUS', 'cover-duelo', 'cyan', '4.2K', false, 8),
  ('asteroids', 'ASTEROIDS',
   'Gira, acelera y dispara para sobrevivir al campo de asteroides.',
   'Controla tu nave con inercia real en un espacio sin bordes. Cada asteroide grande se parte en fragmentos más pequeños y rápidos, y cada oleada trae más que la anterior. Atrapa el power-up 3x para disparar en abanico.',
   'SHOOTER', 'cover-asteroids', 'magenta', '0', true, 9);
