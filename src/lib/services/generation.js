import { streamText } from "ai";
import { openai } from "@ai-sdk/openai";
import { prisma } from "../prisma.js";

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const MAX_POLL_TIMEOUT_MS = 60000; // 60 seconds maximum generation polling deadline
const POLL_INTERVAL_MS = 1500;

async function generateWithMuApi({ apiKey, imageUrl, prompt, systemPrompt, model, temperature, maxTokens, reasoning, generationRun }) {
  const isVision = Boolean(imageUrl);
  const apiUrl = isVision
    ? "https://api.muapi.ai/api/v1/openrouter-vision"
    : "https://api.muapi.ai/api/v1/any-llm-models";

  const payload = {
    prompt,
    system_prompt: systemPrompt,
    model,
    temperature: parseFloat(temperature),
    max_tokens: parseInt(maxTokens),
    reasoning: Boolean(reasoning),
  };

  if (isVision) {
    payload.images_list = [imageUrl];
  }

  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let errMessage = response.statusText;
    try {
      const errData = await response.json();
      errMessage = errData.detail || errData.error?.message || errData.message || response.statusText;
    } catch {
      try {
        errMessage = await response.text();
      } catch {}
    }

    throw new Error(`MuAPI request failed (${response.status}): ${errMessage}`);
  }

  const data = await response.json();
  const requestId = data.request_id;
  if (!requestId) {
    throw new Error("Failed to initialize upstream generation task");
  }

  // Update generation run with upstream request ID
  await prisma.generationRun.update({
    where: { id: generationRun.id },
    data: { requestId, status: "running" },
  });

  // 4. Bounded polling with deadline safeguard
  let completedText = "";
  const startTime = Date.now();

  while (Date.now() - startTime < MAX_POLL_TIMEOUT_MS) {
    await delay(POLL_INTERVAL_MS);

    const checkRes = await fetch(`https://api.muapi.ai/api/v1/predictions/${requestId}/result`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
      },
    });

    if (checkRes.ok) {
      const checkData = await checkRes.json();
      const state = (checkData.status || checkData.state || "processing").toLowerCase();

      if (state === "completed" || state === "succeeded") {
        completedText =
          checkData.outputs?.[0] ||
          (typeof checkData.output === "string" ? checkData.output : "") ||
          checkData.output?.text ||
          checkData.output?.choices?.[0]?.message?.content ||
          checkData.response ||
          "";
        break;
      } else if (state === "failed") {
        throw new Error("Generation task failed upstream");
      } else if (state === "cancelled") {
        throw new Error("Generation was cancelled");
      }
    }
  }

  if (!completedText && Date.now() - startTime >= MAX_POLL_TIMEOUT_MS) {
    throw new Error("Generation timed out.");
  }

  return completedText;
}

/**
 * Service to manage model generations with durable lifecycle,
 * idempotent credit ledger entries, and bounded polling.
 */
export class GenerationService {
  /**
   * Executes a generation request.
   */
  static async run({
    chatId,
    userId,
    action = "generate", // "generate" | "regenerate" | "swipe" | "continue"
    targetMessageId = null,
    model = "google/gemini-2.5-flash",
    temperature = 1.0,
    maxTokens = 2048,
    reasoning = false,
    systemPrompt,
    prompt,
    imageUrl = null,
    cost = 2,
    customApiKey = null,
    onDelta = null, // called with each chunk of reply text as it arrives
  }) {
    const isUsingCustomKey = Boolean(customApiKey && customApiKey.trim().length > 0);
    if (!isUsingCustomKey) model = "gpt-4o-mini";
    const effectiveCost = isUsingCustomKey ? 0 : cost;
    const idempotencyKey = `gen_${chatId}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    // 1. Check user credit balance if using site credits
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new Error("User account not found");
    }

    if (!isUsingCustomKey && user.credits < effectiveCost) {
      const err = new Error(`Insufficient credits. Required: ${effectiveCost}, Available: ${user.credits}`);
      err.statusCode = 402;
      throw err;
    }

    // 2. Create durable GenerationRun and CreditLedgerEntry transaction
    let ledgerEntry = null;
    let generationRun = null;

    if (!isUsingCustomKey && effectiveCost > 0) {
      // Deduct credits and record ledger entry
      await prisma.$transaction(async (tx) => {
        const debit = await tx.user.updateMany({
          where: { id: userId, credits: { gte: effectiveCost } },
          data: { credits: { decrement: effectiveCost } },
        });

        if (!debit.count) throw Object.assign(new Error("Insufficient credits"), { statusCode: 402 });

        ledgerEntry = await tx.creditLedgerEntry.create({
          data: {
            userId,
            amount: -effectiveCost,
            type: "generation_charge",
            status: "reserved",
            idempotencyKey,
            description: `Model generation (${model}) for chat ${chatId}`,
          },
        });

        generationRun = await tx.generationRun.create({
          data: {
            chatId,
            targetMessageId,
            action,
            status: "submitted",
            provider: isUsingCustomKey ? "muapi" : "openai",
            model,
            cost: effectiveCost,
            settingsSnapshot: JSON.stringify({ temperature, maxTokens, reasoning, isUsingCustomKey }),
            promptSnapshot: prompt,
          },
        });
      });
    } else {
      generationRun = await prisma.generationRun.create({
        data: {
          chatId,
          targetMessageId,
          action,
          status: "submitted",
          provider: isUsingCustomKey ? "muapi" : "openai",
          model,
          cost: 0,
          settingsSnapshot: JSON.stringify({ temperature, maxTokens, reasoning, isUsingCustomKey }),
          promptSnapshot: prompt,
        },
      });
    }

    try {
      let completedText, usageJson;
      if (isUsingCustomKey) {
        completedText = await generateWithMuApi({
          apiKey: customApiKey.trim(), imageUrl, prompt, systemPrompt, model,
          temperature, maxTokens, reasoning, generationRun,
        });
        // muapi only returns finished replies, so deliver it as one chunk.
        if (completedText) onDelta?.(completedText);
      } else {
        const content = [{ type: "text", text: prompt }];
        if (imageUrl) content.push({ type: "image", image: new URL(imageUrl) });
        try {
          const result = streamText({
            model: openai.chat(model),
            system: systemPrompt,
            messages: [{ role: "user", content }],
            temperature: Math.min(2, Math.max(0, Number(temperature) || 1)),
            // Credit replies are flat-priced, so cap length server-side.
            maxOutputTokens: Math.min(1024, Math.max(64, Number(maxTokens) || 600)),
            abortSignal: AbortSignal.timeout(MAX_POLL_TIMEOUT_MS),
            maxRetries: 0,
          });
          completedText = "";
          for await (const part of result.fullStream) {
            if (part.type === "text-delta") {
              const chunk = part.text ?? part.delta ?? "";
              completedText += chunk;
              if (chunk) onDelta?.(chunk);
            } else if (part.type === "error") {
              throw part.error instanceof Error ? part.error : new Error(String(part.error));
            }
          }
          const usage = await result.usage;
          const input=usage.inputTokens, output=usage.outputTokens;
          const rates=process.env.ROLELM_RATE_MODEL===model ? [Number(process.env.ROLELM_INPUT_USD_M),Number(process.env.ROLELM_OUTPUT_USD_M)] : [];
          const usd=(input*rates[0]+output*rates[1])/1e6;
          usageJson=JSON.stringify({model,input,output,estimatedUsd:Number.isFinite(usd)?usd:null});
        } catch (err) {
          console.error("[OPENAI_GENERATION_ERROR]", err?.statusCode ?? "", err?.message, err?.responseBody ?? "");
          throw new Error("OpenAI could not complete this reply.");
        }
        if (!completedText?.trim()) throw new Error("OpenAI returned an empty reply.");
      }

      // 5. Successful completion: update GenerationRun and settle ledger
      await prisma.generationRun.update({
        where: { id: generationRun.id },
        data: {
          status: "succeeded",usageJson,
          completedAt: new Date(),
        },
      });

      if (ledgerEntry) {
        await prisma.creditLedgerEntry.update({
          where: { id: ledgerEntry.id },
          data: { status: "settled" },
        });
      }

      // Refresh remaining credits
      const updatedUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { credits: true },
      });

      return {
        text: completedText || "(Empty response)",
        generationRunId: generationRun.id,
        remainingCredits: isUsingCustomKey ? "∞" : updatedUser?.credits ?? 0,
      };
    } catch (err) {
      await this._handleFailure(generationRun.id, ledgerEntry, userId, effectiveCost, err.message);
      throw err;
    }
  }

  /**
   * Internal failure and refund recovery helper
   */
  static async _handleFailure(generationRunId, ledgerEntry, userId, cost, reason) {
    try {
      if (generationRunId) {
        await prisma.generationRun.update({
          where: { id: generationRunId },
          data: {
            status: "failed",
            error: reason,
            completedAt: new Date(),
          },
        });
      }

      if (ledgerEntry && cost > 0 && userId) {
        // Refund credits once
        await prisma.$transaction([
          prisma.user.update({
            where: { id: userId },
            data: { credits: { increment: cost } },
          }),
          prisma.creditLedgerEntry.update({
            where: { id: ledgerEntry.id },
            data: { status: "refunded" },
          }),
          prisma.creditLedgerEntry.create({
            data: {
              userId,
              generationRunId,
              amount: cost,
              type: "generation_refund",
              status: "settled",
              idempotencyKey: `ref_${ledgerEntry.idempotencyKey}`,
              description: `Refund for failed generation (${reason})`,
            },
          }),
        ]);
      }
    } catch (refundError) {
      console.error("[CRITICAL_REFUND_ERROR]", refundError.message);
    }
  }
}
