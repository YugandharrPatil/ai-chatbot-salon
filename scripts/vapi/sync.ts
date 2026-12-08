import {
  BOOK_APPOINTMENT_TOOL,
  CHECK_AVAILABILITY_TOOL,
  GET_SALON_INFO_TOOL,
  JOIN_WAITLIST_TOOL,
  SALON_ASSISTANT_CONFIG,
} from "./config";

const VAPI_BASE_URL = "https://api.vapi.ai";
const apiKey = process.env.VAPI_PRIVATE_KEY;

if (!apiKey) {
  console.error(
    "❌ Error: VAPI_PRIVATE_KEY is missing from environment variables.",
  );
  process.exit(1);
}

const headers = {
  Authorization: `Bearer ${apiKey}`,
  "Content-Type": "application/json",
};

/**
 * Sync or create a given tool definition in Vapi
 */
async function syncSingleTool(
  toolConfig: {
    type: "function";
    function: {
      name: string;
      description: string;
      parameters: Record<string, unknown>;
    };
  },
  existingTools: Array<{
    id: string;
    name?: string;
    function?: { name?: string };
  }>,
): Promise<string> {
  const toolName = toolConfig.function.name;
  const match = existingTools.find(
    (t) => (t.function?.name || t.name) === toolName,
  );

  if (match) {
    console.log(`⚡ Updating tool '${toolName}' (ID: ${match.id})...`);
    const updateRes = await fetch(`${VAPI_BASE_URL}/tool/${match.id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify(toolConfig),
    });

    if (!updateRes.ok) {
      throw new Error(
        `Failed to update tool '${toolName}': ${updateRes.status} ${await updateRes.text()}`,
      );
    }
    const updated = await updateRes.json();
    console.log(`✅ Tool '${toolName}' updated.`);
    return updated.id;
  }

  console.log(`➕ Creating tool '${toolName}'...`);
  const createRes = await fetch(`${VAPI_BASE_URL}/tool`, {
    method: "POST",
    headers,
    body: JSON.stringify(toolConfig),
  });

  if (!createRes.ok) {
    throw new Error(
      `Failed to create tool '${toolName}': ${createRes.status} ${await createRes.text()}`,
    );
  }
  const created = await createRes.json();
  console.log(`✅ Tool '${toolName}' created (ID: ${created.id}).`);
  return created.id;
}

/**
 * Sync or create the Salon AI Concierge Assistant with attached tools
 */
async function syncAssistant(toolIds: string[]): Promise<string> {
  console.log("🔍 Checking existing Vapi assistants...");
  const listRes = await fetch(`${VAPI_BASE_URL}/assistant`, { headers });
  if (!listRes.ok) {
    throw new Error(
      `Failed to list assistants: ${listRes.status} ${await listRes.text()}`,
    );
  }

  const existingAssistants = (await listRes.json()) as Array<{
    id: string;
    name: string;
  }>;

  const targetName = SALON_ASSISTANT_CONFIG.name;
  const match = existingAssistants.find((a) => a.name === targetName);

  const webhookUrl =
    process.env.VAPI_WEBHOOK_URL ||
    (process.env.APP_URL
      ? `${process.env.APP_URL.replace(/\/$/, "")}/api/vapi/webhook`
      : undefined);

  console.log(`🌐 Assistant Webhook Target: ${webhookUrl || "None (Not Set)"}`);

  const assistantPayload: Record<string, unknown> = {
    name: SALON_ASSISTANT_CONFIG.name,
    firstMessage: SALON_ASSISTANT_CONFIG.firstMessage,
    voice: SALON_ASSISTANT_CONFIG.voice,
    silenceTimeoutSeconds: SALON_ASSISTANT_CONFIG.silenceTimeoutSeconds,
    maxDurationSeconds: SALON_ASSISTANT_CONFIG.maxDurationSeconds,
    model: {
      ...SALON_ASSISTANT_CONFIG.model,
      toolIds,
    },
    serverMessages: SALON_ASSISTANT_CONFIG.serverMessages,
  };

  if (webhookUrl) {
    assistantPayload.server = {
      url: webhookUrl,
      timeoutSeconds: 20,
      ...(process.env.VAPI_WEBHOOK_SECRET
        ? { secret: process.env.VAPI_WEBHOOK_SECRET }
        : {}),
    };
  }

  if (match) {
    console.log(
      `⚡ Updating existing assistant '${targetName}' (ID: ${match.id})...`,
    );
    const updateRes = await fetch(`${VAPI_BASE_URL}/assistant/${match.id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify(assistantPayload),
    });

    if (!updateRes.ok) {
      throw new Error(
        `Failed to update assistant: ${updateRes.status} ${await updateRes.text()}`,
      );
    }
    const updated = await updateRes.json();
    console.log(`✅ Assistant '${targetName}' updated successfully.`);
    return updated.id;
  }

  console.log(`➕ Creating new assistant '${targetName}'...`);
  const createRes = await fetch(`${VAPI_BASE_URL}/assistant`, {
    method: "POST",
    headers,
    body: JSON.stringify(assistantPayload),
  });

  if (!createRes.ok) {
    throw new Error(
      `Failed to create assistant: ${createRes.status} ${await createRes.text()}`,
    );
  }
  const created = await createRes.json();
  console.log(`✅ Assistant '${targetName}' created (ID: ${created.id}).`);
  return created.id;
}

async function main() {
  try {
    console.log("🚀 Starting Salon Vapi Assistant synchronization...\n");

    const listRes = await fetch(`${VAPI_BASE_URL}/tool`, { headers });
    const existingTools = listRes.ok ? await listRes.json() : [];

    const checkAvailId = await syncSingleTool(
      CHECK_AVAILABILITY_TOOL,
      existingTools,
    );
    const bookAptId = await syncSingleTool(
      BOOK_APPOINTMENT_TOOL,
      existingTools,
    );
    const joinWaitlistId = await syncSingleTool(
      JOIN_WAITLIST_TOOL,
      existingTools,
    );
    const salonInfoId = await syncSingleTool(
      GET_SALON_INFO_TOOL,
      existingTools,
    );

    const assistantId = await syncAssistant([
      checkAvailId,
      bookAptId,
      joinWaitlistId,
      salonInfoId,
    ]);

    console.log("\n=======================================================");
    console.log("🎉 SALON VAPI ASSISTANT SYNC COMPLETE");
    console.log(`Check Availability Tool: ${checkAvailId}`);
    console.log(`Book Appointment Tool:   ${bookAptId}`);
    console.log(`Join Waitlist Tool:      ${joinWaitlistId}`);
    console.log(`Salon Info Tool:         ${salonInfoId}`);
    console.log(`Assistant ID:            ${assistantId}`);
    console.log("=======================================================\n");
    console.log("Tip: Add NEXT_PUBLIC_VAPI_ASSISTANT_ID to your .env file!");
  } catch (error) {
    console.error("❌ Sync failed:", error);
    process.exit(1);
  }
}

main();
