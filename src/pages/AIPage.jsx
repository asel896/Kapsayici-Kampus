import React, { useState, useEffect, useRef } from "react";
import { PageTitle, Card } from "../components/CommonUI/CommonUI";
import { useGlobal } from "../context/GlobalContext";
import "./AIPage.css";

export default function AIPage({ scene }) {
  const initialMessage = { 
    role: "assistant", 
    text: "Merhaba! Ben senin AI akademik koçunum. Bana bir hedef söyle, sana otomatik çalışma planı çıkarıp görevlerine ekleyeyim! 🎯", 
    time: Date.now() 
  };

  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem("aiMessages");
      return saved ? JSON.parse(saved) : [initialMessage];
    } catch { return [initialMessage]; }
  });
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [backendFeatures, setBackendFeatures] = useState({ summary: "", feedback: "", motivation: "" });
  const bottomRef = useRef(null);

  useEffect(() => { localStorage.setItem("aiMessages", JSON.stringify(messages)); }, [messages]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  const getAuthHeaders = () => {
    const token = localStorage.getItem("token") || "";
    return {
      "Content-Type": "application/json",
      ...(token ? { "Authorization": `Bearer ${token}` } : {})
    };
  };

  // Akıllı Plan Oluşturma ve Chat
  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg = { role: "user", text: input.trim(), time: Date.now() };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setLoading(true);
    
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/v1/ai/chat`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ message: userMsg.text }),
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Plan oluşturulurken hata çıktı.");
      
      setMessages((m) => [...m, { role: "assistant", text: data.response, time: Date.now() }]);
    } catch (e) {
      setMessages((m) => [...m, { role: "assistant", text: "⚠️ Bağlantı/Yetki Hatası: " + e.message, time: Date.now() }]);
    }
    setLoading(false);
  };

  // Özet, Geribildirim, Motivasyon Tetikleyicileri
  const triggerBackendFeature = async (endpoint, featureKey) => {
    setLoading(true);
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/v1/ai/${endpoint}`, {
        method: "POST",
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Veri çekilemedi.");
      
      let textResponse = "";
      if (featureKey === "summary") textResponse = data.summary;
      if (featureKey === "feedback") textResponse = data.feedback;
      if (featureKey === "motivation") textResponse = data.motivation_quote;

      setMessages((m) => [...m, { role: "assistant", text: textResponse, time: Date.now() }]);
    } catch (e) {
      setMessages((m) => [...m, { role: "assistant", text: `⚠️ ${featureKey} yüklenemedi: ` + e.message, time: Date.now() }]);
    }
    setLoading(false);
  };

  // Sohbet Geçmişini Temizleme Fonksiyonu
  const clearChatHistory = () => {
    if (window.confirm("Sohbet geçmişini sıfırlamak istediğine emin misin?")) {
      setMessages([initialMessage]); 
      localStorage.removeItem("aiMessages"); 
    }
  };

  return (
    <div className="ai-container">
      <PageTitle sub="Kapsayıcı Kampüs AI Altyapısı">AI Akademik Planlayıcı</PageTitle>
      
      <div className="insights-grid" style={{ marginBottom: 20 }}>
        <button onClick={() => triggerBackendFeature("summarize-day", "summary")} className="insight-card" style={{ cursor: "pointer", border: "none", background: "rgba(255,255,255,0.03)" }}>
          <div className="insight-value" style={{ color: scene.accent }}>📊</div>
          <div className="insight-label">Günlük Özetimi Çıkar</div>
        </button>
        <button onClick={() => triggerBackendFeature("focus-feedback", "feedback")} className="insight-card" style={{ cursor: "pointer", border: "none", background: "rgba(255,255,255,0.03)" }}>
          <div className="insight-value" style={{ color: scene.accent }}>⚡</div>
          <div className="insight-label">Verimlilik Analizi Yap</div>
        </button>
        <button onClick={() => triggerBackendFeature("motivation", "motivation")} className="insight-card" style={{ cursor: "pointer", border: "none", background: "rgba(255,255,255,0.03)" }}>
          <div className="insight-value" style={{ color: scene.accent }}>🔥</div>
          <div className="insight-label">Beni Motive Et</div>
        </button>
      </div>

      <Card className="chat-card">
        <div className="chat-messages">
          {messages.map((m, i) => (
            <div key={i} style={{ justifyContent: m.role === "user" ? "flex-end" : "flex-start", display: "flex" }}>
              <div className="message-bubble" style={{ background: m.role === "user" ? `${scene.accent}30` : "rgba(255,255,255,0.06)" }}>
                <div>{m.text}</div>
                <div className="message-time">{new Date(m.time).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}</div>
              </div>
            </div>
          ))}
          {loading && <div style={{ color: scene.accent, fontSize: 13 }}>Yapay Zeka İşlemi Yapılıyor...</div>}
          <div ref={bottomRef} />
        </div>

        <div className="quick-prompts">
          {["Veri Yapıları sınavına çalışma planı hazırla", "FastAPI projesini bitirmek için yol haritası çıkar", "Bugün çok verimsizdim, ne yapmalıyım?"].map((q) => (
            <button key={q} onClick={() => setInput(q)} className="quick-prompt-btn">{q}</button>
          ))}
        </div>

        {/*Sohbet Giriş Alanı ve Yeni Temizleme Butonu */}
        <div className="chat-input-area">
          <button 
            type="button" 
            className="chat-clear-btn"
            onClick={clearChatHistory}
            title="Sohbeti Sıfırla"
          >
            🗑️
          </button>
          <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendMessage()} placeholder="Hedefini buraya yaz..." className="chat-input" />
          <button onClick={sendMessage} disabled={loading} style={{ background: scene.accent, color: "#111" }} className="ai-button">→</button>
        </div>
      </Card>
    </div>
  );
}