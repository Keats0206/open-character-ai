import { scenes, tools } from "./story";
export const library = [
  ...scenes.map((s) => ({
    path: "/scenarios/" + s.slug,
    title: s.title + " · " + s.slug.replaceAll("-", " ") + " AI roleplay",
    description: s.opening,
    slug: s.slug,
  })),
  ...Object.entries(tools).map(([tool, title]) => ({
    path: "/tools/" + tool,
    title,
    tool,
    description:
      "Use the " +
      title +
      " to create an editable story premise and play the first scene for free.",
  })),
  ...[
    "survival",
    "crime",
    "magic",
    "ghost",
    "future",
    "journey",
    "identity",
    "secrets",
    "adventure",
    "time",
  ].map((tag, i) => {
    const picks = [
      [0, 6, 19],
      [1, 4, 21],
      [2, 8, 29],
      [5, 11, 20],
      [15, 16, 18],
      [3, 7, 28],
      [14, 17, 23],
      [9, 22, 27],
      [10, 12, 24],
      [13, 25, 26],
    ][i].map((j) => scenes[j]);
    return {
      path: "/prompts/" + tag,
      title: tag + " roleplay prompts",
      description: picks.map((s) => s.title).join(" · "),
      picks,
    };
  }),
];
