import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Game } from "@/game/Game";
import { TitleScreen } from "@/game/TitleScreen";
import { loadingAnimation } from "@/game/assets";
import { clearSave, readSave } from "@/game/saveStore";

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
  const [playing, setPlaying] = useState<"new" | "continue" | null>(() => (import.meta.env.DEV && new URLSearchParams(window.location.search).has("play") ? "new" : null));
  // The progress saved in this browser, if any. This page is never drawn on the server, so it can be read at once.
  const [save] = useState(readSave);
  // Fetch the loading animation while the title shows, so it plays the moment a game is started.
  useEffect(() => {
    const img = new Image();
    img.src = loadingAnimation.url;
  }, []);
  // Quit loads the page afresh: the title screen comes back with the progress just saved, and no ?play.
  if (playing) return <Game save={playing === "continue" ? save : null} onQuit={() => window.location.assign(window.location.pathname)} />;
  return (
    <TitleScreen
      hasSave={save !== null}
      onNewGame={() => {
        clearSave();
        setPlaying("new");
      }}
      onContinue={() => setPlaying("continue")}
    />
  );
}
