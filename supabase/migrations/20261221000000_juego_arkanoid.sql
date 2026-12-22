-- SPEC 08 — Juego ARKANOID jugable con leaderboard

insert into public.games
  (id, title, short, long, cat, cover, color, plays, playable, sort_order)
values
  ('arkanoid', 'ARKANOID',
   'Rompe los cinco muros sin dejar caer la pelota.',
   'Mueve la paleta con el ratón o las flechas y mantén la pelota en juego. Cada bloque vale 10 puntos. Cinco muros distintos, cada uno más rápido que el anterior, y solo tres vidas para derribarlos todos.',
   'ARCADE', 'cover-arkanoid', 'yellow', '0', true, 11);
