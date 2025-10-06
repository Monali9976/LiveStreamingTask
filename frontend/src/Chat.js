import React, { useEffect, useState } from 'react';

export default function Chat({ onSend, username }){
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');

  useEffect(()=>{
    async function loadHistory(){
      try{
        const roomId = 'room1';
        const res = await fetch(`${process.env.REACT_APP_SERVER_URL || 'http://localhost:5000'}/api/rooms/${roomId}/chats`);
        const data = await res.json();
        setMessages(data);
      }catch(e){}
    }
    loadHistory();
    function onMsg(e){ setMessages(prev => [...prev, e.detail]); }
    window.addEventListener('chat-message', onMsg);
    return ()=> window.removeEventListener('chat-message', onMsg);
  }, []);

  function send(){
    if(!text) return;
    onSend(text);
    setMessages(prev => [...prev, { username, text, timestamp: new Date().toISOString() }]);
    setText('');
  }

  return (
    <div className="bg-white p-2 rounded shadow">
      <div style={{height: '300px', overflow:'auto'}} className="mb-2 p-1 border">
        {messages.map((m,i)=>(<div key={i}><b>{m.username}</b>: {m.text} <span className="text-gray-500 text-xs">({new Date(m.timestamp).toLocaleTimeString()})</span></div>))}
      </div>
      <div className="flex gap-2">
        <input value={text} onChange={e=>setText(e.target.value)} className="border p-1 flex-1" placeholder="Type..." />
        <button onClick={send} className="bg-blue-600 text-white px-3 py-1 rounded">Send</button>
      </div>
    </div>
  );
}
