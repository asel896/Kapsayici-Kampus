import React, { useState, useEffect, useRef } from "react";
import "./CommunityChat.css";
import { useGlobal } from "../context/GlobalContext";

export default function CommunityChat() {
  const { careerData } = useGlobal();
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const ws = useRef(null);
  const chatBottomRef = useRef(null);

  const currentUsername = careerData?.username || "Gezgin";

  useEffect(() => {
    ws.current = new WebSocket("ws://127.0.0.1:8000/ws/chat");

    ws.current.onmessage = (event) => {
      try {
        const newMessage = JSON.parse(event.data);
        setMessages((prev) => [...prev, newMessage]);
      } catch (e) {
        console.error("Mesaj okunurken hata oluştu:", e);
      }
    };

    return () => {
      if (ws.current) ws.current.close();
    };
  }, []);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = (e) => {
    if (e.key === "Enter" && inputMessage.trim() !== "") {
      const payload = {
        text: inputMessage,
        user: currentUsername,
        timestamp: new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })
      };
      
      if (ws.current && ws.current.readyState === WebSocket.OPEN) {
        ws.current.send(JSON.stringify(payload));
      }
      setInputMessage("");
    }
  };

  return (
    <div className="community-chat-card">
      <div className="chat-header">
        <h3>Genel Sohbet</h3>
      </div>
      
      <div className="chat-messages-area">
        {messages.map((msg, index) => (
          <div key={index} className="chat-line">
            <span className="chat-user">{msg.user}:</span>
            <span className="chat-text">{msg.text}</span>
            <span className="chat-time">{msg.timestamp}</span>
          </div>
        ))}
        <div ref={chatBottomRef} />
      </div>

      <div className="chat-input-zone">
        <input
          type="text"
          placeholder="Mesajınızı yazıp Enter'a basın..."
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          onKeyDown={handleSendMessage}
        />
      </div>
    </div>
  );
}