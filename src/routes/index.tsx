import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Game } from "@/game/Game";
import { TitleScreen } from "@/game/TitleScreen";
import { loadingAnimation } from "@/game/assets";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Elise Quest" },
      { name: "description", content: "Walk around a cosy bedroom as Elise in this small 3D game." },
      { property: "og:title", content: "Elise Quest" },
      { property: "og:description", content: "Walk around a cosy bedroom as Elise in this small 3D game." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  // Dev builds: ?play skips the title screen, for checks of the game itself.
  const [playing, setPlaying] = useState(() => import.meta.env.DEV && new URLSearchParams(window.location.search).has("play"));
  // Fetch the loading animation while the title shows, so it plays the moment Play is pressed.
  useEffect(() => {
    const img = new Image();
    img.src = loadingAnimation.url;
  }, []);
  return playing ? <Game /> : <TitleScreen onPlay={() => setPlaying(true)} />;
}
