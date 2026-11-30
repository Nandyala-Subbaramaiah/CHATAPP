import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  useParams,
} from "react-router-dom";

import ChatHeader from "../components/chat/ChatHeader";
import MessageList from "../components/chat/MessageList";
import MessageInput from "../components/chat/MessageInput";

import {
  getMessages,
  sendMessage as sendMessageApi,
} from "../api/messageApi";
import { getCurrentUser } from "../api/authApi";
import { getConversation } from "../api/conversationApi";

import useWebSocket from "../hooks/useWebSocket";


function ChatPage() {

  const {
    conversationId,
  } = useParams();


  // -------------------------
  // State
  // -------------------------

  const [
    currentUserId,
    setCurrentUserId,
  ] = useState(null);

  const [
    userError,
    setUserError,
  ] = useState("");

  const [
    messages,
    setMessages,
  ] = useState([]);

  const [
    conversation,
    setConversation,
  ] = useState(null);

  const [
    searchQuery,
    setSearchQuery,
  ] = useState("");

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    loadError,
    setLoadError,
  ] = useState("");

  const [
    sending,
    setSending,
  ] = useState(false);

  const [
    sendError,
    setSendError,
  ] = useState("");

  const [
    online,
    setOnline,
  ] = useState(false);

  const [
    typing,
    setTyping,
  ] = useState(false);

  const loadRequestId = useRef(0);

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then(({ user_id }) => {
        if (active) {
          setCurrentUserId(user_id);
        }
      })
      .catch((error) => {
        console.error("Failed to identify current user:", error);
        if (active) {
          setUserError("Couldn't verify your account. Please sign in again.");
        }
      });

    return () => {
      active = false;
    };
  }, []);


  // -------------------------
  // Load messages
  // -------------------------

  const loadMessages = useCallback(async () => {
    if (!conversationId) {
      return;
    }

    const requestId = ++loadRequestId.current;

    setLoading(true);
    setLoadError("");

    getConversation(conversationId)
      .then((data) => {
        if (requestId === loadRequestId.current) {
          setConversation(data);
        }
      })
      .catch((error) => {
        console.error("Failed to load conversation:", error);
        if (requestId === loadRequestId.current) {
          setConversation(null);
        }
      });

    try {
      const data = await getMessages(conversationId);
      if (requestId === loadRequestId.current) {
        setMessages(data);
      }
    } catch (error) {
      console.error("Failed to load messages:", error);
      if (requestId === loadRequestId.current) {
        const details = error instanceof Error
          ? error.message
          : "Unknown error";
        setLoadError(`Couldn't load messages. ${details} Try again.`);
      }
    } finally {
      if (requestId === loadRequestId.current) {
        setLoading(false);
      }
    }
  }, [conversationId]);


  // -------------------------
  // Load messages
  // when conversation changes
  // -------------------------

  useEffect(() => {
    if (!conversationId) {
      return;
    }

    loadMessages();

    return () => {
      loadRequestId.current += 1;
    };
  }, [conversationId, loadMessages]);


  // -------------------------
  // WebSocket events
  // -------------------------

  const handleWebSocketMessage =
    useCallback((data) => {

      console.log(
        "WebSocket event:",
        data
      );


      switch (data.type) {

        case "NEW_MESSAGE":

          setMessages(
            (currentMessages) => {

              const exists =
                currentMessages.some(
                  (message) =>
                    message.id ===
                    data.message.id
                );

              if (exists) {
                return currentMessages;
              }

              return [
                ...currentMessages,
                data.message,
              ];

            }
          );

          break;


        case "USER_ONLINE":

          if (String(data.user_id) !== String(currentUserId)) {
            setOnline(true);
          }

          break;


        case "USER_OFFLINE":

          if (String(data.user_id) !== String(currentUserId)) {
            setOnline(false);
          }

          break;


        case "TYPING_START":

          setTyping(true);

          break;


        case "TYPING_STOP":

          setTyping(false);

          break;


        default:

          console.log(
            "Unknown event:",
            data.type
          );

      }

    }, [currentUserId]);


  // -------------------------
  // WebSocket
  // -------------------------

  useWebSocket(
    conversationId,
    handleWebSocketMessage
  );

  const filteredMessages = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) {
      return messages;
    }

    return messages.filter((message) => {
      const content = message.message ?? message.content ?? "";
      const sender = message.sender_id ?? message.senderId ?? "";

      return `${content} ${sender}`
        .toString()
        .toLowerCase()
        .includes(query);
    });
  }, [messages, searchQuery]);

  const otherParticipant = conversation?.participants?.find(
    (participant) => String(participant.user_id) !== String(currentUserId)
  );
  const conversationName =
    otherParticipant?.username || `Conversation ${conversationId || "-"}`;


  // -------------------------
  // Send message
  // -------------------------

  async function sendMessage(
    text
  ) {

    try {

      setSendError("");
      setSending(true);

      const sentMessage = await sendMessageApi(
        conversationId,
        text
      );

      setMessages((currentMessages) => {
        const alreadyReceived = currentMessages.some(
          (message) => message.id === sentMessage.id
        );

        return alreadyReceived
          ? currentMessages
          : [...currentMessages, sentMessage];
      });

    } catch (error) {

      console.error(
        "Failed to send message:",
        error
      );
      setSendError("Message wasn't sent. Please try again.");

      throw error;

    } finally {

      setSending(false);

    }

  }


  // -------------------------
  // UI
  // -------------------------

  return (

    <main className="chat-shell">

      <ChatHeader
        conversation={{ name: conversationName }}
        conversationId={
          conversationId
        }
        online={
          online
        }
        typing={
          typing
        }
        searchQuery={
          searchQuery
        }
        onSearchChange={
          setSearchQuery
        }
      />


      {loading ? (

        <p className="chat-state">
          Loading messages...
        </p>

      ) : loadError ? (

        <div className="chat-state chat-state--error" role="alert">
          <p>{loadError}</p>
          <button className="text-button" onClick={loadMessages}>
            Retry
          </button>
        </div>

      ) : (

        <MessageList
          messages={filteredMessages}
          currentUserId={currentUserId}
        />

      )}

      {userError && (
        <p className="send-error" role="alert">{userError}</p>
      )}

      <MessageInput
        onSend={
          sendMessage
        }
        sending={
          sending
        }
        disabled={currentUserId === null}
      />

      {sendError && (
        <p className="send-error" role="alert">
          {sendError}
        </p>
      )}

    </main>

  );

}


export default ChatPage;