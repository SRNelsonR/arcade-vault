-- SPEC 07 — Juego TETRIS jugable con leaderboard

insert into public.games
  (id, title, short, long, cat, cover, color, plays, playable, sort_order)
values
  ('tetris', 'TETRIS',
   'Encaja las piezas y limpia líneas antes de que el tablero se llene.',
   'Ocho piezas caen sobre un tablero de 10×20: siete geométricas y una tuerca metálica que llega cuando menos la esperas. Muévelas, rótalas y déjalas caer para completar líneas. Cada 10 líneas sube el nivel y la caída se acelera. Apunta con la pieza fantasma y planea con la vista previa.',
   'PUZZLE', 'cover-tetris', 'cyan', '0', true, 10);
