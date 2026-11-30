import { WS_BASE_URL } from "../config";

let socket = null;


export function connectWebSocket(
  conversation_id,
  onMessage
) {

  if (socket) {
    socket.close();
  }

  const url = `${WS_BASE_URL}/ws/${conversation_id}`;

  console.log("Opening WebSocket:", url);
  const connection = new WebSocket(url);
  socket = connection;


  connection.onopen = () => {

    console.log("WebSocket connected", url);
    const token = localStorage.getItem("access_token");
    if (!token) {
      connection.close(1008, "Authentication required");
      return;
    }

    connection.send(JSON.stringify({
      type: "AUTH",
      token,
    }));

  };


  connection.onmessage = (event) => {

    try {

      const data =
        JSON.parse(event.data);

      if (typeof onMessage === "function") {
        onMessage(data);
      }

    } catch (error) {

      console.error(
        "Invalid WebSocket message:",
        error
      );

    }
  };


  connection.onerror = (error) => {

    console.error("WebSocket error:", url, error);

  };


  connection.onclose = () => {

    console.log(
      "WebSocket disconnected"
    );

  };


  return connection;

}


export function sendSocketMessage(
  payload
) {

  if (!socket || socket.readyState !== WebSocket.OPEN) {
    return;
  }

  socket.send(
    JSON.stringify(payload)
  );

}


export function disconnectWebSocket() {

  if (socket) {

    socket.close();

    socket = null;

  }

}