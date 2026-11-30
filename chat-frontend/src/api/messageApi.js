import { apiClient } from "./apiClient";

export async function getMessages(
  conversation_id
) {
  return apiClient(`/messages/${conversation_id}`);
}

export async function sendMessage(
  conversationId,
  text
) {
  return apiClient("/messages/", {
    method: "POST",
    body: JSON.stringify({
      conversation_id: conversationId,
      message: text,
    }),
  });
}