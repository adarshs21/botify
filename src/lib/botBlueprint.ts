export type BodyFinish =
  | "classic_green"
  | "matte_clay"
  | "soccer_ball"
  | "circuit_glow"
  | "travel_stickers";

export type EyeStyle = "classic" | "happy" | "cool" | "sleepy" | "heart" | "star";

export type HairStyle =
  | "none"
  | "parted_wavy"
  | "bangs_long"
  | "braids_dreads"
  | "curly_top"
  | "spiky_cyber"
  | "bob_cut";

export type BeardStyle = "none" | "full_beard" | "mustache" | "goatee";

export type GlassesStyle =
  | "none"
  | "thick_square"
  | "round_retro"
  | "cat_eye"
  | "aviator"
  | "cyber_visor";

export type HeadwearStyle =
  | "none"
  | "gaming_headset"
  | "cowboy_hat"
  | "baseball_cap"
  | "beanie"
  | "crown"
  | "flower_crown";

export type OutfitStyle =
  | "none"
  | "blazer_tie"
  | "sweater"
  | "tshirt_graphic"
  | "hawaiian_shirt"
  | "zip_hoodie"
  | "overalls"
  | "denim_dress"
  | "astronaut_suit"
  | "scarf_jersey";

export type BottomStyle = "none" | "floral_shorts" | "jeans" | "slacks" | "pleated_skirt";

export type HeldProp =
  | "none"
  | "laptop"
  | "gamepad"
  | "coffee_cup"
  | "boba_tea"
  | "camera"
  | "microphone"
  | "book"
  | "flower_bouquet";

export type SideProp =
  | "none"
  | "pool_float"
  | "beach_ball"
  | "electric_guitar"
  | "amp_speaker"
  | "skateboard"
  | "vinyl_turntable"
  | "gift_box"
  | "trophy";

export type BotPose = "standing" | "waving" | "hero" | "grooving";

export interface BotBlueprint {
  title: string;
  bodyFinish: BodyFinish;
  bodyColor: string;
  eyeStyle: EyeStyle;
  hairStyle: HairStyle;
  hairColor: string;
  beardStyle: BeardStyle;
  beardColor: string;
  glasses: GlassesStyle;
  glassesColor: string;
  headwear: HeadwearStyle;
  headwearColor: string;
  outfit: OutfitStyle;
  outfitColor: string;
  outfitAccentColor: string;
  bottom: BottomStyle;
  bottomColor: string;
  heldProp: HeldProp;
  sideProp: SideProp;
  pose: BotPose;
}

export const DEFAULT_BOT_BLUEPRINT: BotBlueprint = {
  title: "Weekend Explorer Bot",
  bodyFinish: "classic_green",
  bodyColor: "#3ddc84",
  eyeStyle: "classic",
  hairStyle: "parted_wavy",
  hairColor: "#4a372c",
  beardStyle: "none",
  beardColor: "#4a372c",
  glasses: "thick_square",
  glassesColor: "#1d6fa5",
  headwear: "none",
  headwearColor: "#1a1c1e",
  outfit: "blazer_tie",
  outfitColor: "#787570",
  outfitAccentColor: "#1b4d89",
  bottom: "floral_shorts",
  bottomColor: "#c82d26",
  heldProp: "laptop",
  sideProp: "beach_ball",
  pose: "standing",
};
