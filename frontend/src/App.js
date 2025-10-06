import React, { useState } from 'react';
import Auth from './Auth';
import VideoRoom from './VideoRoom';

export default function App(){
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [username, setUsername] = useState(localStorage.getItem('username') || '');
  const [roomId, setRoomId] = useState('room1');

  if(!token) return <Auth onAuth={(t, u)=>{ localStorage.setItem('token', t); localStorage.setItem('username', u); setToken(t); setUsername(u); }} />;

  return (
    <div className="p-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold">Live Streaming - Monali</h1>
          <div>
            <input value={roomId} onChange={e=>setRoomId(e.target.value)} className="border p-1 mr-2" />
            <button onClick={()=>{ localStorage.removeItem('token'); localStorage.removeItem('username'); window.location.reload(); }} className="bg-red-500 text-white px-3 py-1 rounded">Logout</button>
          </div>
        </div>
        <VideoRoom roomId={roomId} username={username} token={token} />
      </div>
    </div>
  );
}
