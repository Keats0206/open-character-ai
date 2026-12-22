import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSeoCharacter, seoCharacterId } from "@/lib/seo-characters";

// Original characters featured on the home page, from the public library.
const FEATURED = [
  "captain-mira-vex", "kaito-arashi", "ignis-ancient-dragon", "detective-rin-kurosawa",
  "the-dungeon-master", "count-vesper-nightshade", "glitch-netrunner", "fenrick-werewolf",
  "lady-cordelia-villainess", "captain-redd-pirate", "morwen-hedge-witch", "sam-noir-private-eye",
  "marco-cafe-owner", "eleanor-haunted-manor-ghost", "don-vittorio-mafia-boss",
];

// The database row is created by ensureSeoCharacter() when a chat starts.
const featuredCharacters = FEATURED.map((slug) => {
  const c = getSeoCharacter(slug);
  return {
    id: seoCharacterId(slug),
    name: c.name,
    avatar: c.emoji || "🎭",
    profileUrl: c.portrait,
    description: c.tagline || c.description,
    scenario: c.scenario || "",
    isCustom: false,
    isPublic: true,
  };
});

export async function GET() {
  let customList = [];
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;

    // Fetch only user-created/custom characters
    customList = await prisma.character.findMany({
      where: {
        isCustom: true,
        OR: [
          { isPublic: true },
          userId ? { userId } : null
        ].filter(Boolean)
      },
      orderBy: { createdAt: "asc" },
    });
  } catch (error) {
    console.error("[CHARACTERS_GET_WARNING] Database access failed, falling back to featured characters:", error);
  }

  // Combine featured characters with DB custom characters
  const combinedList = [...featuredCharacters, ...customList];

  return NextResponse.json({ characters: combinedList });
}

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id || null;

    const body = await req.json();
    const {
      name,
      avatar,
      profile_url,
      description,
      personality,
      systemPrompt,
      greeting,
      scenario = "",
      exampleDialogue = "",
      alternateGreetings = [],
      tags = [],
      creatorNotes = "",
      is_public,
    } = body;

    if (
      !name ||
      !avatar ||
      !description ||
      !personality ||
      !systemPrompt ||
      !greeting
    ) {
      return NextResponse.json(
        { error: "Missing parameters" },
        { status: 400 },
      );
    }

    const newCharacter = await prisma.character.create({
      data: {
        name,
        avatar,
        profileUrl: profile_url || null,
        description,
        personality,
        systemPrompt,
        greeting,
        scenario: scenario || "",
        exampleDialogue: exampleDialogue || "",
        alternateGreetings: typeof alternateGreetings === "string" ? alternateGreetings : JSON.stringify(alternateGreetings),
        tags: typeof tags === "string" ? tags : JSON.stringify(tags),
        creatorNotes: creatorNotes || "",
        isCustom: true,
        isPublic: typeof is_public === "boolean" ? is_public : true,
        userId: userId,
      },
    });

    return NextResponse.json({ character: newCharacter }, { status: 201 });
  } catch (error) {
    console.error("[CHARACTERS_POST_ERROR]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { characterId, isPublic } = body;

    if (!characterId || typeof isPublic !== "boolean") {
      return NextResponse.json(
        { error: "Missing parameters" },
        { status: 400 }
      );
    }

    const char = await prisma.character.findUnique({
      where: { id: characterId }
    });

    if (!char) {
      return NextResponse.json({ error: "Character not found" }, { status: 404 });
    }

    if (char.userId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updated = await prisma.character.update({
      where: { id: characterId },
      data: { isPublic }
    });

    return NextResponse.json({ character: updated });
  } catch (error) {
    console.error("[CHARACTERS_PATCH_ERROR]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
