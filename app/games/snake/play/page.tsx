import type { Metadata } from "next";
import { SnakePlayer } from "@/components/games/snake-player";

export const metadata: Metadata = {
  title: "SNAKE · Arcade Vault",
  description: "Juega a SNAKE en Arcade Vault.",
};

export default function SnakePlayPage() {
  return <SnakePlayer />;
}
