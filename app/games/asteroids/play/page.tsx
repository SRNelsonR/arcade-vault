import type { Metadata } from "next";
import { AsteroidsPlayer } from "@/components/games/asteroids-player";

export const metadata: Metadata = {
  title: "ASTEROIDS · Arcade Vault",
  description: "Juega a ASTEROIDS en Arcade Vault.",
};

export default function AsteroidsPlayPage() {
  return <AsteroidsPlayer />;
}
