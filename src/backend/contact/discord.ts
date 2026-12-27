import type { ContactRequest } from "@/backend/types";

const contactRoleId = "1538970608388546641";

export async function sendDiscordMessage(data: ContactRequest, webhookUrl: string) {
  const content = [
    `<@&${contactRoleId}>`,
    `Name: ${data.name}`,
    `Email: ${data.email}`,
    "Message:",
    data.message
  ].join("\n");

  if (content.length > 2000) throw new Error("Discord message is too long.");

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: "Biotech UTD - Contact",
      content,
      allowed_mentions: { parse: [], roles: [contactRoleId] }
    })
  });

  if (!response.ok) throw new Error("Failed to send message to Discord.");
}
