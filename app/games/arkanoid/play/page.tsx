import type { Metadata } from "next";
import { ArkanoidPlayer } from "@/components/games/arkanoid-player";

export const metadata: Metadata = {
  title: "ARKANOID · Arcade Vault",
  description: "Juega a ARKANOID en Arcade Vault.",
};

export default function ArkanoidPlayPage() {
  return <ArkanoidPlayer />;
}
