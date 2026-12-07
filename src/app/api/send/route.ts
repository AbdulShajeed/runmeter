import { handleSend } from "@/lib/ai/send";

/**
 * POST /api/send: forward one prompt to a model with the caller's own key
 * (x-runmeter-key header) and stream the reply back. Nothing is stored.
 */
export async function POST(request: Request) {
  return handleSend(request);
}
