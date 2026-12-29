import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, getOwnedChat } from "@/lib/auth-helpers";
import { assemblePrompt, findMatchingLoreEntries } from "@/lib/prompt-builder";
import { getActiveLoreEntriesForChat } from "@/lib/lorebook";
import { GenerationService } from "@/lib/services/generation";
import { getAllowance } from "@/lib/allowance";
import { HOSTED_MODEL } from "@/lib/models";
import { adsAllowedInRegion } from "@/lib/gravity-privacy";
import { fetchChatAd, isGravityEnabled, AD_EVERY_N_REPLIES } from "@/lib/gravity";

export async function GET(req, { params }) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Secure owner authorization check
    const chat = await getOwnedChat(user.id, id);
    if (!chat) {
      return NextResponse.json({ error: "Chat thread not found or access denied" }, { status: 404 });
    }

    let messages = await prisma.message.findMany({
      where: { chatId: id },
      orderBy: { createdAt: "asc" },
      include: {
        swipes: {
          orderBy: { index: "asc" },
        },
      },
    });

    // If chat thread is blank, seed the character greeting and initial swipe
    if (messages.length === 0) {
      const greetingContent = chat.character.greeting || "Hello!";

      const greetingMessage = await prisma.message.create({
        data: {
          chatId: id,
          role: "assistant",
          speaker: chat.character.name,
          content: greetingContent,
          swipes: {
            create: {
              index: 0,
              content: greetingContent,
              selected: true,
            },
          },
        },
        include: {
          swipes: true,
        },
      });

      messages = [greetingMessage];
    }

    // Parse persisted settings if any
    let settings = null;
    if (chat.settings) {
      try {
        settings = JSON.parse(chat.settings);
      } catch {}
    }

    return NextResponse.json({
      messages,
      repliesLeft: user.customApiKey ? null : (await getAllowance(user.id)).repliesLeft,
      adsAvailable: !user.customApiKey && isGravityEnabled() && adsAllowedInRegion(req.headers),
      chat: {
        id: chat.id,
        title: chat.title,
        settings,
        scenarioOverride: chat.scenarioOverride,
        character: chat.character,
      },
    });
  } catch (error) {
    console.error("[MESSAGES_GET_ERROR]", error.message);
    return NextResponse.json({ error: "Failed to load chat messages" }, { status: 500 });
  }
}

export async function POST(req, { params }) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const chat = await getOwnedChat(user.id, id);
    if (!chat) {
      return NextResponse.json({ error: "Chat thread not found or access denied" }, { status: 404 });
    }

    const body = await req.json();
    const {
      content,
      imageUrl,
      action = "generate", // "generate" | "regenerate" | "swipe" | "continue"
      targetMessageId = null,
      model = "google/gemini-2.5-flash",
      temperature = 1.0,
      maxTokens = 2048,
      reasoning = false,
      scenarioOverride,
    } = body;

    // Optional scenario override update
    if (scenarioOverride !== undefined && scenarioOverride !== chat.scenarioOverride) {
      await prisma.chat.update({
        where: { id },
        data: { scenarioOverride },
      });
      chat.scenarioOverride = scenarioOverride;
    }

    // Check custom API key if present
    const headerApiKey = req.headers.get("x-custom-api-key");
    const customApiKey = headerApiKey || body.customApiKey || user.customApiKey || null;
    const isUsingCustomKey = Boolean(customApiKey && customApiKey.trim().length > 0);
    const allowance = isUsingCustomKey ? null : await getAllowance(user.id);
    if (allowance && allowance.repliesLeft < 1) {
      return NextResponse.json({ error: "You’ve used today’s free replies. Your conversation is saved." }, { status: 402 });
    }

    // Persist chat generation settings
    const settingsObj = { model: isUsingCustomKey ? model : HOSTED_MODEL, temperature, maxTokens, reasoning: isUsingCustomKey && reasoning };
    await prisma.chat.update({
      where: { id },
      data: {
        settings: JSON.stringify(settingsObj),
        updatedAt: new Date(),
      },
    });

    let userMessage = null;

    // Handle normal "generate" turn
    if (action === "generate") {
      if (!content || !content.trim()) {
        return NextResponse.json({ error: "Message content is required" }, { status: 400 });
      }

      // Persist the user turn
      userMessage = await prisma.message.create({
        data: {
          chatId: id,
          role: "user",
          speaker: user.name || "User",
          content: content.trim(),
          imageUrl: imageUrl || null,
        },
      });
    }

    // Load recent history for prompt assembly
    const previousMessages = await prisma.message.findMany({
      where: { chatId: id },
      orderBy: { createdAt: "asc" },
    });

    // Separate recent conversation history from the active turn prompt
    let historyMessages = previousMessages;
    let inputPrompt = content;

    if (action === "generate") {
      // Exclude current user turn from system prompt history (it is passed directly as prompt)
      historyMessages = previousMessages.filter((m) => m.id !== userMessage?.id);
      inputPrompt = content;
    } else if (action === "continue") {
      // Continue continues the last assistant response
      historyMessages = previousMessages;
      inputPrompt = "[Please continue your previous response seamlessly.]";
    } else if (action === "regenerate" || action === "swipe") {
      // Target assistant message is being replaced / given a new swipe
      const targetId = targetMessageId || [...previousMessages].reverse().find((m) => m.role === "assistant")?.id;
      const targetIndex = targetId ? previousMessages.findIndex((m) => m.id === targetId) : -1;
      const effectiveMessages = targetIndex >= 0 ? previousMessages.slice(0, targetIndex) : previousMessages;

      // Find the preceding user turn to serve as the prompt
      const lastUserTurn = [...effectiveMessages].reverse().find((m) => m.role === "user");
      inputPrompt = lastUserTurn ? lastUserTurn.content : "Continue the roleplay.";

      // History includes prior messages up to the user turn
      historyMessages = lastUserTurn ? effectiveMessages.filter((m) => m.id !== lastUserTurn.id) : effectiveMessages;
    }

    // Resolve lorebook entries
    const availableLore = await getActiveLoreEntriesForChat(user.id, chat.characterId);
    const recentText = previousMessages.slice(-5).map((m) => m.content).join(" ");
    const activeLoreEntries = findMatchingLoreEntries(recentText, availableLore);

    // Assemble modular prompt with last 10 messages of conversation history in system prompt
    const { systemPrompt } = assemblePrompt({
      character: chat.character,
      chat,
      messages: historyMessages,
      activeLoreEntries,
      storySummary: chat.storySummary,
      historyCount: 10,
    });

    // Gravity ad: free daily replies only (credits and personal keys are ad-free), new turns only, frequency-capped.
    // Runs in parallel with generation and never touches the prompt or saved messages.
    const assistantReplyCount = previousMessages.filter((m) => m.role === "assistant").length;
    const adEligible =
      body.allowAds === true && isGravityEnabled() &&
      action === "generate" &&
      allowance?.free > 0 &&
      assistantReplyCount % AD_EVERY_N_REPLIES === 0;
    const adPromise = adEligible
      ? fetchChatAd(req, body, previousMessages.slice(-4))
      : Promise.resolve(null);

    // Stream the reply as newline-delimited JSON events:
    // start -> delta (repeated) -> done | error. Saving and billing happen after the last delta.
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const send = (event) => {
          try {
            controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
          } catch {
            // Client went away; keep going so the reply is still saved.
          }
        };
        try {
          send({ type: "start", userMessage });
          const generationResult = await GenerationService.run({
            onDelta: (text) => send({ type: "delta", text }),
            chatId: id,
            userId: user.id,
            action,
            targetMessageId,
            model,
            temperature,
            maxTokens,
            reasoning,
            systemPrompt,
            prompt: inputPrompt,
            imageUrl: action === "generate" ? imageUrl : null,
            customApiKey,
          });

          let assistantMessage = null;

          if (action === "swipe" && targetMessageId) {
            // Add a new swipe alternative to existing assistant message
            const existingMessage = await prisma.message.findUnique({
              where: { id: targetMessageId },
              include: { swipes: true },
            });

            if (!existingMessage) {
              throw Object.assign(new Error("Target message for swipe not found"), { statusCode: 404 });
            }

            const nextIndex = existingMessage.swipes.length;
            // Mark earlier swipes as unselected
            await prisma.messageSwipe.updateMany({
              where: { messageId: targetMessageId },
              data: { selected: false },
            });

            const newSwipe = await prisma.messageSwipe.create({
              data: {
                messageId: targetMessageId,
                index: nextIndex,
                content: generationResult.text,
                generationRunId: generationResult.generationRunId,
                selected: true,
              },
            });

            // Update message content to match newly selected swipe
            assistantMessage = await prisma.message.update({
              where: { id: targetMessageId },
              data: {
                content: generationResult.text,
                editedAt: new Date(),
              },
              include: {
                swipes: { orderBy: { index: "asc" } },
              },
            });
          } else if (action === "regenerate") {
            // Find the latest assistant message
            const lastAssistantMessage = [...previousMessages].reverse().find((m) => m.role === "assistant");
            if (lastAssistantMessage) {
              const existingSwipes = await prisma.messageSwipe.findMany({
                where: { messageId: lastAssistantMessage.id },
              });

              await prisma.messageSwipe.updateMany({
                where: { messageId: lastAssistantMessage.id },
                data: { selected: false },
              });

              await prisma.messageSwipe.create({
                data: {
                  messageId: lastAssistantMessage.id,
                  index: existingSwipes.length,
                  content: generationResult.text,
                  generationRunId: generationResult.generationRunId,
                  selected: true,
                },
              });

              assistantMessage = await prisma.message.update({
                where: { id: lastAssistantMessage.id },
                data: {
                  content: generationResult.text,
                  editedAt: new Date(),
                },
                include: {
                  swipes: { orderBy: { index: "asc" } },
                },
              });
            }
          } else {
            // Normal generate or continue: create new assistant message
            assistantMessage = await prisma.message.create({
              data: {
                chatId: id,
                role: "assistant",
                speaker: chat.character.name,
                content: generationResult.text,
                swipes: {
                  create: {
                    index: 0,
                    content: generationResult.text,
                    generationRunId: generationResult.generationRunId,
                    selected: true,
                  },
                },
              },
              include: {
                swipes: true,
              },
            });
          }


          send({
            type: "done",
            userMessage,
            assistantMessage,
            repliesLeft: generationResult.repliesLeft,
            sponsored: await adPromise,
          });
        } catch (error) {
          console.error("[MESSAGES_POST_ERROR]", error.message);
          send({ type: "error", error: error.message || "Generation error", status: error.statusCode || 500 });
        } finally {
          try { controller.close(); } catch {}
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    console.error("[MESSAGES_POST_ERROR]", error.message);
    const status = error.statusCode || 500;
    return NextResponse.json({ error: error.message || "Generation error" }, { status });
  }
}
