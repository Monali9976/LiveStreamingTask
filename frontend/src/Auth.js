import React, { useState } from 'react';

const API = process.env.REACT_APP_SERVER_URL || 'http://localhost:5000';

export default function Auth({ onAuth }){
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('monali');
  const [password, setPassword] = useState('password');

  async function submit(e){
    e.preventDefault();
    const res = await fetch(`${API}/api/auth/${mode}`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ username, password }) });
    const data = await res.json();
    if(data.token){ onAuth(data.token, data.username); }
    else alert(data.error || 'Auth failed');
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <form onSubmit={submit} className="bg-white p-6 rounded shadow w-80">
        <h2 className="text-xl mb-4">{mode==='login' ? 'Login' : 'Signup'}</h2>
        <input className="w-full border p-2 mb-2" value={username} onChange={e=>setUsername(e.target.value)} placeholder="username" />
        <input className="w-full border p-2 mb-2" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="password" />
        <button className="w-full bg-blue-600 text-white p-2 rounded">{mode==='login' ? 'Login' : 'Signup'}</button>
        <div className="text-sm mt-2">
          <button type="button" onClick={()=>setMode(mode==='login'?'signup':'login')} className="text-blue-600">{mode==='login' ? 'Create account' : 'Have account? Login'}</button>
        </div>
      </form>
    </div>
  );
}
