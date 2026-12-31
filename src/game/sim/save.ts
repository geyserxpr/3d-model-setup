import { OUTFITS, createCloset, type Closet, type OutfitId } from "./closet";
import { circleBlocked, standIn, type RoomId } from "./collision";
import { BROTHER_RADIUS, BROTHER_ROOM, createBrother, type Brother } from "./brother";
import { createFriend, type Friend } from "./friend";
import { PLAYER_RADIUS, SPAWN, createPlayer, type PlayerState } from "./player";
import {
  CLOTHES_QUEST,
  FOOD_QUEST,
  FRIDGE_QUEST,
  HOME_QUEST,
  HUG_SECONDS,
  PAY_QUEST,
  STORE_QUEST,
  createStory,
  findQuest,
  phoneBusy,
  tidyBusy,
  type QuestId,
  type Story,
} from "./story";

/** Where the progress is kept in the browser's localStorage. */
export const SAVE_KEY = "elise-quest:save";
/** Bump when the shape of SaveData changes: older saves are then ignored. */
export const SAVE_VERSION = 1;
/** How often the game looks whether there is new progress to save. */
export const SAVE_EVERY_MS = 1000;

const QUEST_TITLES: Record<QuestId, string> = {
  fridge: FRIDGE_QUEST,
  clothes: CLOTHES_QUEST,
  store: STORE_QUEST,
  food: FOOD_QUEST,
  pay: PAY_QUEST,
  home: HOME_QUEST,
};
const ROOMS: RoomId[] = ["bedroom", "living", "washroom", "store"];

/** The saved progress: only what cannot be worked out again. */
export interface SaveData {
  version: number;
  /** Where she stands, in her room's own coordinates. */
  player: { room: RoomId; x: number; z: number; yaw: number };
  camYaw: number;
  outfit: OutfitId;
  /** The quests on screen; their titles come from the game. */
  quests: { id: QuestId; done: boolean }[];
  fridgeChecked: boolean;
  /**
   * Where her little brother stands once he has arrived, or null before she comes home from the
   * store. Coming home, Aly, the call, the doorbell and the hug run in one go, so a save is
   * always before all of it or after all of it.
   */
  brother: { x: number; z: number; yaw: number } | null;
}

/** Everything a game is made of that a save can hold or bring back. */
export interface World {
  player: PlayerState;
  camYaw: number;
  story: Story;
  closet: Closet;
  friend: Friend;
  brother: Brother;
}

/**
 * True when the game is at rest: nobody is talking, no cutscene or door is in progress, and
 * the run of scenes that starts when she comes home is either still ahead or over.
 */
export function canSave(w: World & { travelling: boolean }): boolean {
  const s = w.story;
  if (w.travelling || s.line !== null || s.opening !== null || s.fridgeScene !== null) return false;
  if (s.quests.length === 0 || w.closet.phase !== "closed") return false;
  if (phoneBusy(s) || tidyBusy(s) || s.hug.phase === "playing") return false;
  if (findQuest(s, "home")?.done) return s.hug.phase === "done" && w.brother.phase === "here";
  return w.friend.phase === "away";
}

const round = (n: number) => Math.round(n * 1000) / 1000;

export function takeSave(w: World): SaveData {
  const { player: p, brother: b } = w;
  return {
    version: SAVE_VERSION,
    player: { room: p.room, x: round(p.x), z: round(p.z), yaw: round(p.yaw) },
    camYaw: round(w.camYaw),
    outfit: w.closet.outfit,
    quests: w.story.quests.map((q) => ({ id: q.id, done: q.done })),
    fridgeChecked: w.story.fridgeChecked,
    brother: b.phase === "here" ? { x: round(b.x), z: round(b.z), yaw: round(b.yaw) } : null,
  };
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Read saved text. Anything that is not a save of this version gives null. */
export function parseSave(text: string | null): SaveData | null {
  if (!text) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(raw) || raw["version"] !== SAVE_VERSION) return null;
  const p = raw["player"];
  if (!isRecord(p)) return null;
  const room = ROOMS.find((r) => r === p["room"]);
  const { x, z, yaw } = p;
  if (!room || !isNumber(x) || !isNumber(z) || !isNumber(yaw)) return null;
  const camYaw = raw["camYaw"];
  const outfit = OUTFITS.find((o) => o.id === raw["outfit"])?.id;
  const fridgeChecked = raw["fridgeChecked"];
  if (!isNumber(camYaw) || !outfit || typeof fridgeChecked !== "boolean") return null;
  const list = raw["quests"];
  if (!Array.isArray(list) || list.length === 0) return null;
  const quests: SaveData["quests"] = [];
  for (const q of list as unknown[]) {
    if (!isRecord(q)) return null;
    const id = q["id"];
    const done = q["done"];
    if (typeof id !== "string" || !(id in QUEST_TITLES) || typeof done !== "boolean") return null;
    quests.push({ id: id as QuestId, done });
  }
  let brother: SaveData["brother"] = null;
  const b = raw["brother"];
  if (b !== null && b !== undefined) {
    if (!isRecord(b)) return null;
    const { x: bx, z: bz, yaw: byaw } = b;
    if (!isNumber(bx) || !isNumber(bz) || !isNumber(byaw)) return null;
    brother = { x: bx, z: bz, yaw: byaw };
  }
  return { version: SAVE_VERSION, player: { room, x, z, yaw }, camYaw, outfit, quests, fridgeChecked, brother };
}

/** A game from the start: she gets out of bed. */
export function newGame(): World {
  standIn("friend", null);
  standIn("brother", null);
  return {
    player: createPlayer(),
    camYaw: SPAWN.camYaw,
    story: createStory({ opening: true }),
    closet: createCloset(),
    friend: createFriend(),
    brother: createBrother(),
  };
}

/** The game as it was saved: no opening, nobody talking, she stands where she stood. */
export function restoreSave(save: SaveData): World {
  const w = newGame();
  w.story = createStory();
  w.story.line = null;
  w.story.quests = save.quests.map((q) => ({ id: q.id, title: QUEST_TITLES[q.id], done: q.done }));
  w.story.fridgeChecked = save.fridgeChecked;
  w.closet.outfit = save.outfit;
  // A room whose floor has changed since the save may have furniture where she stood: then she wakes by her bed.
  if (!circleBlocked(save.player.x, save.player.z, PLAYER_RADIUS, save.player.room)) {
    Object.assign(w.player, save.player);
    w.camYaw = save.camYaw;
  }
  if (save.brother) {
    // Everything from coming home to the hug is behind her.
    w.story.friendTalk = "done";
    w.story.phone = { phase: "done", t: 0 };
    w.story.tidy = { phase: "done", t: 0 };
    w.story.hug = { phase: "done", t: HUG_SECONDS };
    w.friend.phase = "gone";
    Object.assign(w.brother, save.brother, { phase: "here" });
    standIn("brother", { room: BROTHER_ROOM, x: w.brother.x, z: w.brother.z, radius: BROTHER_RADIUS });
  }
  return w;
}
