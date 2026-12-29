-- SPEC 09 — Juego SNAKE jugable con leaderboard

insert into public.games
  (id, title, short, long, cat, cover, color, plays, playable, sort_order)
values
  ('snake', 'SNAKE',
   'Come fruta, crece y no te estrelles.',
   'Guía la serpiente con las flechas o WASD y come toda la fruta que puedas. Cada pieza vale 10 puntos y te alarga un tramo. Cada 5 frutas sube el nivel y todo va más rápido. Si tocas un muro o te muerdes, se acabó.',
   'ARCADE', 'cover-snake-frutas', 'green', '0', true, 12);
