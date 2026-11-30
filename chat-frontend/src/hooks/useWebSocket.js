import {
  useEffect,
  useRef,
} from "react";

import {
  connectWebSocket,
  disconnectWebSocket,
} from "../services/websocketService";


function useWebSocket(
  conversation_id,
  onMessage
) {
  const onMessageRef = useRef(onMessage);

  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {

    if (!conversation_id) {
      return;
    }


    const socket =
      connectWebSocket(
        conversation_id,
        (data) => onMessageRef.current?.(data)
      );


    return () => {

      disconnectWebSocket();

    };

  }, [
    conversation_id,
  ]);

}


export default useWebSocket;