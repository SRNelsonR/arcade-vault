"use client";

import { useEffect, useRef, useState } from "react";
import { GameOverModal } from "@/components/player/game-over-modal";
import { PlayerHud } from "@/components/player/player-hud";
import { H, START_LIVES, W } from "@/games/asteroids/constants";
import {
  createAsteroidsGame,
  type AsteroidsGame,
  type AsteroidsSnapshot,
} from "@/games/asteroids/engine";
import { useSession } from "@/lib/session";

const INITIAL: AsteroidsSnapshot = {
  score: 0,
  lives: START_LIVES,
  level: 1,
  paused: false,
  tripleShot: 0,
};

export function AsteroidsPlayer() {
  const { user, saveScore } = useSession();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<AsteroidsGame | null>(null);
  const [snapshot, setSnapshot] = useState(INITIAL);
  const [finalScore, setFinalScore] = useState<number | null>(null); // null = partida en curso
  const [saved, setSaved] = useState(false);
  // null = el jugador aún no editó el nombre; se usa el de la sesión (o INVITADO).
  const [nameDraft, setNameDraft] = useState<string | null>(null);

  const name = nameDraft ?? user?.name ?? "INVITADO";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = createAsteroidsGame(canvas, {
      onChange: setSnapshot,
      onGameOver: setFinalScore,
    });
    gameRef.current = game;
    return () => {
      game.destroy();
      gameRef.current = null;
      // Next conserva el estado de la ruta oculta: la partida se descarta sin guardar.
      setFinalScore(null);
      setSaved(false);
    };
  }, []);

  const restart = () => {
    setFinalScore(null);
    setSaved(false);
    gameRef.current?.restart();
  };

  const handleSave = () => {
    if (finalScore === null) return;
    saveScore({ game: "asteroids", score: finalScore, name: name.trim() || "INVITADO" });
    setSaved(true);
  };

  return (
    <div className="av-player fade-in">
      <PlayerHud
        name={name}
        score={snapshot.score}
        lives={snapshot.lives}
        level={snapshot.level}
        paused={snapshot.paused}
        onTogglePause={() => gameRef.current?.togglePause()}
        onEnd={() => gameRef.current?.end()}
        exitHref="/juegos/asteroids"
      />

      <div className="crt">
        <div className="crt-screen">
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            aria-label="Campo de juego de ASTEROIDS"
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
          />
          {snapshot.paused && (
            <div className="crt-content" style={{ background: "rgba(0,0,0,0.6)", zIndex: 5 }}>
              <div>
                <div className="pixel neon-yellow" style={{ fontSize: 22 }}>EN PAUSA</div>
                <div
                  className="mono"
                  style={{ fontSize: 11, color: "var(--ink-dim)", marginTop: 10, letterSpacing: "0.16em" }}
                >
                  PULSA REANUDAR, P O ESC PARA CONTINUAR
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="crt-bottom">
          <span className="led">SEÑAL OK</span>
          <span>ASTEROIDS · CRT-83 · 60 HZ</span>
          <span>← → GIRAR · ↑ ACELERAR · ESPACIO DISPARAR</span>
        </div>
      </div>

      {finalScore !== null && (
        <GameOverModal
          score={finalScore}
          name={name}
          onNameChange={setNameDraft}
          saved={saved}
          onSave={handleSave}
          onRestart={restart}
        />
      )}
    </div>
  );
}
