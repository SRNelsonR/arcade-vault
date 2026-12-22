import type { Metadata } from "next";
import { TetrisPlayer } from "@/components/games/tetris-player";
export const metadata: Metadata = {
  title: "TETRIS · Arcade Vault",
  description: "Juega a TETRIS en Arcade Vault.",
};
export default function TetrisPlayPage() {
  return <TetrisPlayer />;
}
