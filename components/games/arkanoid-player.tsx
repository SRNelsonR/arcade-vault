"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  GameOverModal,
  type SaveStatus,
} from "@/components/player/game-over-modal";
import { PlayerHud } from "@/components/player/player-hud";
import { H, START_LIVES, W } from "@/games/arkanoid/constants";
import {
  createArkanoidGame,
  type ArkanoidGame,
  type ArkanoidSnapshot,
} from "@/games/arkanoid/engine";
import { rememberPlayerName, useRememberedPlayerName } from "@/lib/player-name";
import { insertScore, toPlayerName } from "@/lib/scores";
import { useSession } from "@/lib/session";
import { createClient } from "@/lib/supabase/client";

const INITIAL: ArkanoidSnapshot = {
  score: 0,
  lives: START_LIVES,
  level: 1,
  paused: false,
};

export function ArkanoidPlayer() {
  const { user } = useSession();
  const rememberedName = useRememberedPlayerName();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<ArkanoidGame | null>(null);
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
    const game = createArkanoidGame(canvas, {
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
        gameId: "arkanoid",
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
        lives={snapshot.lives}
        level={snapshot.level}
        paused={snapshot.paused}
        onTogglePause={() => gameRef.current?.togglePause()}
        onEnd={() => gameRef.current?.end()}
        exitHref="/juegos/arkanoid"
      />

      <div className="crt crt-fit">
        <div className="crt-screen">
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            aria-label="Campo de juego de ARKANOID"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
            }}
          />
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
          <span>ARKANOID · CRT-86 · 60 HZ</span>
          <span>RATÓN O ← → · P PAUSA</span>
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
