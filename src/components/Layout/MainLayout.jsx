import React from "react";

export default function MainLayout({ children }) {
  return (
    <div 
      style={{ 
        width: "100%",
        maxWidth: "100%", 
        margin: "0 auto",   
        color: "white", 
        position: "relative",
        zIndex: 10,         
        boxSizing: "border-box",
        display: "block"    
      }}
    >
      <main 
        style={{ 
          marginTop: "20px", 
          width: "100%",
          display: "block"   
        }}
      >
        {children}
      </main>
    </div>
  );
}