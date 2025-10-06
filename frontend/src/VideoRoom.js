import React, { useEffect, useRef, useState } from 'react';
import io from 'socket.io-client';
import Peer from 'simple-peer';
import Chat from './Chat';
import Whiteboard from './Whiteboard';

const SERVER = process.env.REACT_APP_SERVER_URL || 'http://localhost:5000';

export default function VideoRoom({ roomId, username, token }){
  const [peers, setPeers] = useState({});
  const socketRef = useRef();
  const userVideo = useRef();
  const peersRef = useRef({});
  const [streams, setStreams] = useState({});
  const localStreamRef = useRef();
  const mediaRecorderRef = useRef();
  const [recording, setRecording] = useState(false);
  const recordedChunks = useRef([]);

  useEffect(()=>{
    socketRef.current = io(SERVER, { auth: { token } });
    async function start() {
      const stream = await navigator.mediaDevices.getUserMedia({ video:true, audio:true });
      localStreamRef.current = stream;
      userVideo.current.srcObject = stream;
      socketRef.current.emit('join-room', { roomId, username });

      socketRef.current.on('user-joined', ({ socketId, username: other }) => {
        const peer = new Peer({ initiator: true, trickle: false, stream });
        peer.on('signal', data => socketRef.current.emit('signal', { to: socketId, data }));
        peer.on('stream', remoteStream => setStreams(prev=>({...prev, [socketId]: remoteStream})));
        peersRef.current[socketId] = peer;
        setPeers(prev => ({...prev, [socketId]: peer}));
      });

      socketRef.current.on('signal', ({ from, data }) => {
        if(peersRef.current[from]) peersRef.current[from].signal(data);
        else {
          const peer = new Peer({ initiator: false, trickle: false, stream });
          peer.on('signal', d => socketRef.current.emit('signal', { to: from, data: d }));
          peer.on('stream', remoteStream => setStreams(prev=>({...prev, [from]: remoteStream})));
          peer.signal(data);
          peersRef.current[from] = peer;
          setPeers(prev=>({...prev, [from]: peer}));
        }
      });

      socketRef.current.on('chat-message', (msg)=> window.dispatchEvent(new CustomEvent('chat-message', { detail: msg })));
      socketRef.current.on('whiteboard-data', payload=> window.dispatchEvent(new CustomEvent('whiteboard-data', { detail: payload })));
      socketRef.current.on('user-left', ({ socketId })=> {
        if(peersRef.current[socketId]) { peersRef.current[socketId].destroy(); delete peersRef.current[socketId]; }
        setStreams(prev => { const c = {...prev}; delete c[socketId]; return c; });
      });
    }
    start();
    return ()=> socketRef.current && socketRef.current.disconnect();
  }, [roomId, username, token]);

  async function toggleScreenShare(){
    if(!localStreamRef.current) return;
    if(localStreamRef.current.getVideoTracks()[0].label.includes('screen')) {
      const cam = await navigator.mediaDevices.getUserMedia({ video:true, audio:true });
      replaceTrack(cam);
      localStreamRef.current = cam;
      userVideo.current.srcObject = cam;
    } else {
      const screen = await navigator.mediaDevices.getDisplayMedia({ video:true });
      replaceTrack(screen);
      localStreamRef.current = screen;
      userVideo.current.srcObject = screen;
    }
  }

  function replaceTrack(newStream){
    const newTrack = newStream.getVideoTracks()[0];
    Object.values(peersRef.current).forEach(peer=> {
      try {
        peer.replaceTrack && peer.replaceTrack(peer.streams[0].getVideoTracks()[0], newTrack, peer.streams[0]);
      } catch(e){ }
    });
  }

  function startRecording(){
    recordedChunks.current = [];
    const stream = localStreamRef.current;
    if(!stream) return;
    mediaRecorderRef.current = new MediaRecorder(stream);
    mediaRecorderRef.current.ondataavailable = e => { if(e.data.size>0) recordedChunks.current.push(e.data); };
    mediaRecorderRef.current.onstop = ()=>{
      const blob = new Blob(recordedChunks.current, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `recording_${Date.now()}.webm`; a.click();
    };
    mediaRecorderRef.current.start();
    setRecording(true);
  }
  function stopRecording(){ mediaRecorderRef.current && mediaRecorderRef.current.stop(); setRecording(false); }

  function sendChat(text){ socketRef.current.emit('chat-message', { roomId, text }); }
  function sendWhiteboard(payload){ socketRef.current.emit('whiteboard-data', { roomId, payload }); }

  return (
    <div className="grid grid-cols-3 gap-4">
      <div className="col-span-2">
        <div className="flex gap-2 items-center mb-2">
          <button onClick={toggleScreenShare} className="bg-blue-600 text-white px-3 py-1 rounded">Toggle Screen</button>
          {!recording ? <button onClick={startRecording} className="bg-green-600 text-white px-3 py-1 rounded">Start Recording</button> : <button onClick={stopRecording} className="bg-red-600 text-white px-3 py-1 rounded">Stop Recording</button>}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <video muted ref={userVideo} autoPlay playsInline className="w-full bg-black" style={{height: '300px'}} />
          <div className="grid grid-cols-2 gap-2">
            {Object.keys(streams).map(id => (
              <video key={id} autoPlay playsInline className="w-full bg-black" ref={el=>{ if(el) el.srcObject = streams[id]; }} style={{height:'150px'}} />
            ))}
          </div>
        </div>
        <Whiteboard onEmit={sendWhiteboard} />
      </div>
      <div>
        <Chat onSend={sendChat} username={username} />
      </div>
    </div>
  );
}
