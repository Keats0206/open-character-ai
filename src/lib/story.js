import scenes from "@/content/scenes.json";
export const tools = {
  "character-generator": "AI character generator",
  "backstory-generator": "Character backstory generator",
  "roleplay-starter": "Roleplay starter generator",
};
export function preview(scene, choice, tool, detail = "") {
  const branch = scene?.choices[choice];
  if (
    !branch ||
    !Number.isInteger(choice) ||
    typeof detail !== "string" ||
    detail.length > 240 ||
    (tool !== undefined &&
      (typeof tool !== "string" || !Object.hasOwn(tools, tool)))
  )
    return null;
  const i = scenes.indexOf(scene);
  const identity = [
    "a disgraced envoy",
    "a traveling archivist",
    "a fugitive inventor",
    "an apprentice healer",
    "a missing heir",
    "a retired spy",
  ][i % 6];
  const motive = [
    "find a lost sibling",
    "repay a secret debt",
    "erase a prophecy",
    "clear your name",
    "recover a stolen letter",
  ][(i + choice) % 5];
  const name = ["Robin", "Morgan", "Kit"][choice];
  const premise =
    tool === "character-generator"
      ? `Your role is ${name}, ${identity} trying to ${motive}.`
      : tool === "backstory-generator"
      ? `Years ago you were ${identity}. You abandoned your closest friend to ${motive}. Today their last letter arrived, bearing your own seal.`
      : "";
  return [premise, scene.opening, detail.trim(), branch.action, branch.reply]
    .filter(Boolean)
    .join(" ");
}
export { scenes };
