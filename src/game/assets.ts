// Every model and picture the game loads. The files themselves live in `public/`, inside the
// repository, so a copy of the repository runs anywhere with nothing to upload or configure.
// When a file's contents change, bump its `?v=` so browsers do not keep showing the old one.
const file = (path: string, version = 1) => ({ url: `${path}?v=${version}` });

export const titleModel = file("/models/title_screen.glb");
export const titleLogo = file("/title/elise_quest_title.webp");
// Animated; plays on the black screen while the rooms load.
export const loadingAnimation = file("/title/loading.webp");

export const eliseModel = file("/models/elise_v2.glb", 2); // pajamas
export const eliseSwimsuitModel = file("/models/elise_v2_b.glb");
// Also carries her pink phone and the clips "Look at phone screen" and "Screen to ear".
export const eliseCasualModel = file("/models/elise_v2_c.glb", 4);
export const cashierModel = file("/models/cashier.glb");
// Aly, the friend on the living room sofa. Clips: seated_idle, standing from seated, walking, standing_idle.
export const friendModel = file("/models/friend.glb");

export const bedroomModel = file("/models/bedroom.glb");
export const livingRoomModel = file("/models/living_room.glb", 2);
export const washroomModel = file("/models/washroom.glb");
export const storeModel = file("/models/store.glb");

// Cutscenes
// The opening: Elise alone (the bedroom is the game's own). Clips: "Sit on bed and stand" (shown), "Step forward and stretch" (not shown).
export const openingSceneModel = file("/models/opening_scene.glb");
export const fridgeSceneModel = file("/models/fridge_scene.glb");
export const closetSceneModel = file("/models/closet_scene.glb");

// "Run Up and Hug": her little brother and Elise, without her textures (she wears the casual model's).
export const hugSceneModel = file("/models/hug_scene.glb");
// Her little brother on his own. Clips: Idle, Walk, Sprint, Sit down, Sit, Wave hello.
export const brotherModel = file("/models/brother.glb");

export const outfitPajamas = file("/outfits/outfit_pajamas.webp");
export const outfitSwimsuit = file("/outfits/outfit_swimsuit.webp");
export const outfitCasual = file("/outfits/outfit_casual.webp");
