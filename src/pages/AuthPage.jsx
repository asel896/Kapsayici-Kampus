import React, { useState } from "react";

export default function AuthPage({ onLoginSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [firstName, setFirstName] = useState(""); 
  const [lastName, setLastName] = useState("");   
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    
    const endpoint = isLogin 
      ? "http://127.0.0.1:8000/api/v1/auth/login" 
      : "http://127.0.0.1:8000/api/v1/auth/register";

    try {
      let res;
      
      if (isLogin) {
        const formData = new URLSearchParams();
        formData.append("username", email);
        formData.append("password", password);

        res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: formData.toString(),
        });
      } else {
        res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            email, 
            password,
            first_name: firstName,
            last_name: lastName
          }),
        });
      }

      const data = await res.json();

      if (res.ok) {
        localStorage.setItem("token", data.access_token || data.token);
        if (data.user) {
          localStorage.setItem("buddyocto_user", JSON.stringify(data.user));
        }
        onLoginSuccess();
      } else {
        if (Array.isArray(data.detail)) {
          const customMsg = data.detail.map(err => `${err.loc[1] === 'first_name' ? 'Ad' : err.loc[1] === 'last_name' ? 'Soyad' : err.loc[1]} alanı zorunludur.`).join(" ");
          setError(customMsg);
        } else if (data.detail && typeof data.detail === "object") {
          setError(JSON.stringify(data.detail));
        } else {
          setError(data.detail || "Bir hata oluştu.");
        }
      }
    } catch (err) {
      setError("Backend sunucusuna bağlanılamadı.");
    }
  };

  return (
    <div style={{
      background: "rgba(0, 0, 0, 0.4)", backdropFilter: "blur(16px)",
      border: "1px solid rgba(255, 255, 255, 0.1)", padding: "2.5rem",
      borderRadius: "24px", maxWidth: "400px", width: "90%", color: "white",
      boxShadow: "0 20px 40px rgba(0,0,0,0.5)", textAlign: "center"
    }}>
      <h2 style={{ marginBottom: "1.5rem", fontFamily: "'DM Serif Display', serif", fontSize: "2rem" }}>
        {isLogin ? "Arana Hoş Geldin" : "Kayıt Ol"}
      </h2>

      {error && (
        <p style={{ 
          color: "#ef4444", 
          marginBottom: "1rem", 
          fontSize: "0.85rem", 
          background: "rgba(239, 68, 68, 0.1)", 
          padding: "8px", 
          borderRadius: "8px",
          wordBreak: "break-word"
        }}>
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        
        {!isLogin && (
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <input
              type="text" placeholder="Ad" value={firstName}
              onChange={(e) => setFirstName(e.target.value)} required
              style={{
                padding: "0.8rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.2)",
                background: "rgba(255,255,255,0.05)", color: "white", fontSize: "1rem", width: "50%"
              }}
            />
            <input
              type="text" placeholder="Soyad" value={lastName}
              onChange={(e) => setLastName(e.target.value)} required
              style={{
                padding: "0.8rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.2)",
                background: "rgba(255,255,255,0.05)", color: "white", fontSize: "1rem", width: "50%"
              }}
            />
          </div>
        )}

        <input
          type="email" placeholder="E-posta Adresi" value={email}
          onChange={(e) => setEmail(e.target.value)} required
          style={{
            padding: "0.8rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.2)",
            background: "rgba(255,255,255,0.05)", color: "white", fontSize: "1rem"
          }}
        />
        <input
          type="password" placeholder="Şifre" value={password}
          onChange={(e) => setPassword(e.target.value)} required
          style={{
            padding: "0.8rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.2)",
            background: "rgba(255,255,255,0.05)", color: "white", fontSize: "1rem"
          }}
        />
        <button type="submit" style={{
          padding: "0.8rem", borderRadius: "10px", border: "none",
          background: "#8b5cf6", color: "white", fontWeight: "bold",
          fontSize: "1rem", cursor: "pointer", marginTop: "0.5rem"
        }}>
          {isLogin ? "Giriş Yap" : "Hesap Oluştur"}
        </button>
      </form>

      <p style={{ marginTop: "1.5rem", fontSize: "0.9rem", color: "#9ca3af" }}>
        {isLogin ? "Henüz hesabın yok mu? " : "Zaten üye misin? "}
        <span
          onClick={() => {
            setIsLogin(!isLogin);
            setError("");
          }}
          style={{ color: "#a78bfa", cursor: "pointer", fontWeight: "bold" }}
        >
          {isLogin ? "Kayıt Ol" : "Giriş Yap"}
        </span>
      </p>
    </div>
  );
}