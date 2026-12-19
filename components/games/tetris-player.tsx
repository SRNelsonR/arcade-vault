"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { TetrisNextPiece } from "@/components/games/tetris-next-piece";
import {
  GameOverModal,
  type SaveStatus,
} from "@/components/player/game-over-modal";
import { PlayerHud } from "@/components/player/player-hud";
import { H, W } from "@/games/tetris/constants";
import {
  createTetrisGame,
  type TetrisGame,
  type TetrisSnapshot,
} from "@/games/tetris/engine";
import { rememberPlayerName, useRememberedPlayerName } from "@/lib/player-name";
import { insertScore, toPlayerName } from "@/lib/scores";
import { useSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/client";
const INITIAL: TetrisSnapshot = {
  score: 0,
  level: 1,
  lines: 0,
  next: 1,
  paused: false,
};
export function TetrisPlayer() {
  const { user } = useSession();
  const rememberedName = useRememberedPlayerName();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<TetrisGame | null>(null);
  const [snapshot, setSnapshot] = useState(INITIAL);
  const [finalScore, setFinalScore] = useState<number | null>(null); // null = partida en curso
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  // Cambia con cada partida: una respuesta de guardado de otra partida se ignora.
  const roundRef = useRef(0);
  // Evita dos inserciones si se pulsa GUARDAR antes de que se repinte el botón.
  const savingRef = useRef(false);
  // null = el jugador aún no editó el nombre; se usa el recordado, el de la sesión o INVITADO.
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const name =
    nameDraft ?? (rememberedName ?? user?.name ?? "INVITADO").slice(0, 10);
  const resetSave = useCallback(() => {
    roundRef.current += 1;
    savingRef.current = false;
    setSaveStatus("idle");
  }, []);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = createTetrisGame(canvas, {
      onChange: setSnapshot,
      onGameOver: setFinalScore,
    });
    gameRef.current = game;
    return () => {
      game.destroy();
      gameRef.current = null;
      // Next conserva el estado de la ruta oculta: la partida se descarta sin guardar.
      setFinalScore(null);
      resetSave();
    };
  }, [resetSave]);
  const restart = () => {
    setFinalScore(null);
    resetSave();
    gameRef.current?.restart();
  };
  const handleSave = async () => {
    if (finalScore === null || savingRef.current) return;
    savingRef.current = true;
    const round = roundRef.current;
    const playerName = toPlayerName(name);
    rememberPlayerName(playerName);
    setSaveStatus("saving");
    let result: SaveStatus = "saved";
    try {
      await insertScore(createClient(), {
        gameId: "tetris",
        name: playerName,
        score: finalScore,
      });
    } catch (error) {
      console.error(error);
      result = "error";
    }
    if (round !== roundRef.current) return;
    savingRef.current = false;
    setSaveStatus(result);
  };
  return (
    <div className="av-player fade-in">
      <PlayerHud
        name={name}
        score={snapshot.score}
        lives={null}
        level={snapshot.level}
        paused={snapshot.paused}
        onTogglePause={() => gameRef.current?.togglePause()}
        onEnd={() => gameRef.current?.end()}
        exitHref="/juegos/tetris"
      />
      <div className="crt crt-fit">
        <div className="crt-screen tetris-screen">
          <div className="tetris-stage">
            <canvas
              ref={canvasRef}
              width={W}
              height={H}
              className="tetris-board"
              aria-label="Tablero de TETRIS"
            />
            <aside className="tetris-panel">
              <div className="tetris-stat">
                <span className="tetris-label">SCORE</span>
                <span className="tetris-value">
                  {snapshot.score.toLocaleString("es-ES")}
                </span>
              </div>
              <div className="tetris-stat">
                <span className="tetris-label">LINES</span>
                <span className="tetris-value">{snapshot.lines}</span>
              </div>
              <div className="tetris-stat">
                <span className="tetris-label">LEVEL</span>
                <span className="tetris-value">{snapshot.level}</span>
              </div>
              <div className="tetris-stat">
                <span className="tetris-label">NEXT</span>
                <TetrisNextPiece type={snapshot.next} />
              </div>
              <div className="tetris-stat tetris-controls">
                <span className="tetris-label">CONTROLS</span>
                <ul>
                  <li>
                    <kbd>←</kbd>
                    <kbd>→</kbd> mover
                  </li>
                  <li>
                    <kbd>↑</kbd> rotar
                  </li>
                  <li>
                    <kbd>↓</kbd> bajar
                  </li>
                  <li>
                    <kbd>Space</kbd> caída
                  </li>
                  <li>
                    <kbd>P</kbd> pausa
                  </li>
                </ul>
              </div>
            </aside>
          </div>
          {snapshot.paused && (
            <div
              className="crt-content"
              style={{ background: "rgba(0,0,0,0.6)", zIndex: 5 }}
            >
              <div>
                <div className="pixel neon-yellow" style={{ fontSize: 22 }}>
                  EN PAUSA
                </div>
                <div
                  className="mono"
                  style={{
                    fontSize: 11,
                    color: "var(--ink-dim)",
                    marginTop: 10,
                    letterSpacing: "0.16em",
                  }}
                >
                  PULSA REANUDAR, P O ESC PARA CONTINUAR
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="crt-bottom">
          <span className="led">SEÑAL OK</span>
          <span>TETRIS · CRT-83 · 60 HZ</span>
          <span>← → MOVER · ESPACIO CAÍDA</span>
        </div>
      </div>
      {finalScore !== null && (
        <GameOverModal
          score={finalScore}
          save={{
            name,
            onNameChange: setNameDraft,
            status: saveStatus,
            onSave: handleSave,
          }}
          onRestart={restart}
        />
      )}
    </div>
  );
}
