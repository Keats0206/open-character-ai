// Model behind free and credit replies. People using their own API key pick their own.
export const HOSTED_MODEL = "gpt-6-luna";
export const HOSTED_MODEL_NAME = "GPT-6 Luna";

// Saved chats can still name the previous one, which OpenAI shuts down on 2027-01-14.
export const isHostedModel = (model) => model === HOSTED_MODEL || model === "gpt-4o-mini";
