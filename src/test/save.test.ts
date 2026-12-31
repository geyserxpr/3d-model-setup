import { describe, expect, it } from "vitest";
import { circleBlocked } from "@/game/sim/collision";
import { PLAYER_RADIUS, SPAWN } from "@/game/sim/player";
import { SAVE_VERSION, canSave, newGame, parseSave, restoreSave, takeSave } from "@/game/sim/save";
import { INTRO_LINES, advanceDialogue, arriveIn, checkFridge, findQuest, skipFridgeScene, skipOpening } from "@/game/sim/story";

/** A new game, played until the opening lines are over and "Check the fridge" is on screen. */
function started() {
  const w = { ...newGame(), travelling: false };
  skipOpening(w.story);
  INTRO_LINES.forEach(() => advanceDialogue(w.story));
  return w;
}
const reload = (w: ReturnType<typeof started>) => restoreSave(parseSave(JSON.stringify(takeSave(w)))!);

describe("saving", () => {
  it("does not save during the opening, a line of dialogue, a cutscene or a door", () => {
    const w = { ...newGame(), travelling: false };
    expect(canSave(w)).toBe(false); // she is still getting out of bed
    skipOpening(w.story);
    expect(canSave(w)).toBe(false); // her first line is on screen
    INTRO_LINES.forEach(() => advanceDialogue(w.story));
    expect(canSave(w)).toBe(true);
    expect(canSave({ ...w, travelling: true })).toBe(false);
    w.closet.phase = "opening";
    expect(canSave(w)).toBe(false);
    w.closet.phase = "closed";
    Object.assign(w.player, { room: "living", x: 1.95, z: -3.5 });
    expect(checkFridge(w.story, "living", 1.95, -3.5)).toBe(true);
    expect(canSave(w)).toBe(false); // the fridge clip plays
    skipFridgeScene(w.story);
    expect(canSave(w)).toBe(true);
  });

  it("does not save between coming home and the end of the hug", () => {
    const w = started();
    w.story.quests = [{ id: "home", title: "Go back home", done: false }];
    expect(canSave(w)).toBe(true);
    arriveIn(w.story, "living");
    w.story.line = null;
    expect(canSave(w)).toBe(false);
    w.friend.phase = "gone";
    w.story.hug = { phase: "done", t: 0 };
    w.brother.phase = "here";
    expect(canSave(w)).toBe(true);
  });

  it("brings back the room, the place, the outfit and the quests", () => {
    const w = started();
    Object.assign(w.player, { room: "living", x: 1.9, z: -0.62, yaw: 1.2 });
    w.camYaw = 0.5;
    w.closet.outfit = "casual";
    w.story.fridgeChecked = true;
    w.story.quests = [
      { id: "clothes", title: "Change your clothes", done: true },
      { id: "store", title: "Get to the store", done: false },
    ];
    const back = reload(w);
    expect(back.player).toMatchObject({ room: "living", x: 1.9, z: -0.62, yaw: 1.2 });
    expect(back.camYaw).toBe(0.5);
    expect(back.closet.outfit).toBe("casual");
    expect(back.story.fridgeChecked).toBe(true);
    expect(back.story.quests).toEqual(w.story.quests);
    // No opening and nobody talking: she can walk at once.
    expect(back.story.opening).toBeNull();
    expect(back.story.line).toBeNull();
    expect(back.friend.phase).toBe("away");
    expect(back.brother.phase).toBe("away");
  });

  it("after the hug, brings her brother back, solid, and does not replay the scenes before it", () => {
    const w = started();
    Object.assign(w.player, { room: "living", x: -1.35, z: 1.14, yaw: 0 });
    w.story.quests = [{ id: "home", title: "Go back home", done: true }];
    w.story.hug = { phase: "done", t: 0 };
    w.friend.phase = "gone";
    Object.assign(w.brother, { phase: "here", x: -1.3, z: 1.64, yaw: Math.PI });
    const back = reload(w);
    expect(back.brother).toMatchObject({ phase: "here", x: -1.3, z: 1.64 });
    expect(back.friend.phase).toBe("gone");
    expect(back.story.friendTalk).toBe("done");
    expect(back.story.phone.phase).toBe("done");
    expect(back.story.tidy.phase).toBe("done");
    expect(back.story.hug.phase).toBe("done");
    expect(findQuest(back.story, "home")?.done).toBe(true);
    expect(circleBlocked(-1.3, 1.64, PLAYER_RADIUS, "living")).toBe(true);
    expect(canSave({ ...back, travelling: false })).toBe(true);
    // A new game afterwards has no brother in the way.
    newGame();
    expect(circleBlocked(-1.3, 1.64, PLAYER_RADIUS, "living")).toBe(false);
  });

  it("puts her by her bed when the saved spot is no longer floor", () => {
    const w = started();
    Object.assign(w.player, { room: "living", x: 99, z: 99 });
    const back = reload(w);
    expect(back.player).toMatchObject({ room: "bedroom", x: SPAWN.x, z: SPAWN.z });
  });

  it("ignores text that is not a save of this version", () => {
    const good = takeSave(started());
    expect(parseSave(JSON.stringify(good))).toEqual(good);
    expect(parseSave(null)).toBeNull();
    expect(parseSave("not json")).toBeNull();
    expect(parseSave(JSON.stringify({ ...good, version: SAVE_VERSION + 1 }))).toBeNull();
    expect(parseSave(JSON.stringify({ ...good, outfit: "armour" }))).toBeNull();
    expect(parseSave(JSON.stringify({ ...good, player: { ...good.player, room: "garden" } }))).toBeNull();
    expect(parseSave(JSON.stringify({ ...good, quests: [{ id: "dragon", done: false }] }))).toBeNull();
  });
});
