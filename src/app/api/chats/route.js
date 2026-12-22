import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { preview, scenes } from "@/lib/story";
import { getAllowance } from "@/lib/allowance";
import { ensureSeoCharacter } from "@/lib/seo-characters";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const chatsList = await prisma.chat.findMany({
      where: { userId: session.user.id },
      include: { character: true },
      orderBy: { createdAt: "desc" },
    });

    const { repliesLeft } = await getAllowance(session.user.id);
    return NextResponse.json({ chats: chatsList, repliesLeft });
  } catch (error) {
    console.error("[CHATS_GET_ERROR]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { character_id, forceNew, story } = await req.json();
    if (!character_id) {
      return NextResponse.json(
        { error: "Missing character ID" },
        { status: 400 }
      );
    }

    // Curated library characters live in the repo; make sure the row exists before linking a chat to it.
    await ensureSeoCharacter(character_id);

    if (story) {
      const scene = scenes.find((s) => s.slug === story.slug);
      const context = preview(scene, story.choice, story.tool, story.detail);
      if (!context || character_id !== "seo-" + scene.character)
        return NextResponse.json({ error: "Invalid scene" }, { status: 400 });
      const branch = scene.choices[story.choice];
      const assistant = (content) => ({
        role: "assistant",
        content,
        swipes: { create: { index: 0, content, selected: true } },
      });
      const messages = [
        assistant(scene.opening),
        { role: "user", content: branch.action },
        assistant(branch.reply),
      ];
      const chat = await prisma.chat.create({
        data: {
          userId: session.user.id,
          characterId: character_id,
          title: scene.title,
          scenarioOverride: "RoleLM story • " + context,
          messages: {
            create: messages.map((m, i) => ({
              ...m,
              createdAt: new Date(Date.now() - 10 + i),
            })),
          },
        },
      });
      return NextResponse.json({ chat });
    }
    // Check if an active chat session already exists for this user and character
    let chat = null;
    if (!forceNew) {
      chat = await prisma.chat.findFirst({
        where: {
          userId: session.user.id,
          characterId: character_id,
          OR: [
            { scenarioOverride: null },
            { NOT: { scenarioOverride: { startsWith: "RoleLM story • " } } },
          ],
        },
        include: { character: true },
      });
    }

    // If no chat session, instantiate one
    if (!chat) {
      chat = await prisma.chat.create({
        data: {
          userId: session.user.id,
          characterId: character_id,
        },
        include: { character: true },
      });
    }

    return NextResponse.json({ chat });
  } catch (error) {
    console.error("[CHATS_POST_ERROR]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
