import { NEXT_GRID, PIECES } from "@/games/tetris/constants";
import { pieceBackground } from "@/games/tetris/theme";
/** Vista previa NEXT: la pieza centrada en una cuadrícula de 4×4, como en el original. */
export function TetrisNextPiece({ type }: { type: number }) {
  const shape = PIECES[type] ?? PIECES[1]!;
  const offX = Math.floor((NEXT_GRID - shape[0].length) / 2);
  const offY = Math.floor((NEXT_GRID - shape.length) / 2);
  const cells = [];
  for (let r = 0; r < NEXT_GRID; r++) {
    for (let c = 0; c < NEXT_GRID; c++) {
      const value = shape[r - offY]?.[c - offX] ?? 0;
      cells.push(
        <span
          key={`${r}-${c}`}
          className="tetris-next-cell"
          style={value ? { background: pieceBackground(value) } : undefined}
        />,
      );
    }
  }
  return (
    <div className="tetris-next" role="img" aria-label="Siguiente pieza">
      {cells}
    </div>
  );
}
