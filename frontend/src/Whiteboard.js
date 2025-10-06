import React, { useRef, useEffect, useState } from 'react';

export default function Whiteboard({ onEmit }){
  const canvasRef = useRef();
  const [drawing, setDrawing] = useState(false);

  useEffect(()=>{
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    canvas.width = 800; canvas.height = 300;
    ctx.lineWidth = 2; ctx.lineCap = 'round';
    function handleEvent(e){
      const payload = e.detail;
      if(!payload) return;
      if(payload.type === 'draw'){ const { x0,y0,x1,y1 } = payload; ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1); ctx.stroke(); }
      else if(payload.type === 'clear'){ ctx.clearRect(0,0,canvas.width,canvas.height); }
    }
    window.addEventListener('whiteboard-data', handleEvent);
    return ()=> window.removeEventListener('whiteboard-data', handleEvent);
  }, []);

  function getCtx(){ return canvasRef.current.getContext('2d'); }

  function handleDown(e){ setDrawing(true); const r = canvasRef.current.getBoundingClientRect(); canvasRef.current._prev = { x:e.clientX-r.left, y:e.clientY-r.top }; }
  function handleMove(e){
    if(!drawing) return;
    const r = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const prev = canvasRef.current._prev;
    const ctx = getCtx();
    ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(x,y); ctx.stroke();
    canvasRef.current._prev = { x, y };
    onEmit({ type:'draw', x0: prev.x, y0: prev.y, x1: x, y1: y });
  }
  function handleUp(){ setDrawing(false); }
  function clearBoard(){ getCtx().clearRect(0,0,canvasRef.current.width,canvasRef.current.height); onEmit({ type:'clear' }); }

  return (
    <div className="mt-4">
      <div className="mb-2"><button onClick={clearBoard} className="bg-gray-200 p-1 rounded">Clear</button></div>
      <canvas ref={canvasRef} onMouseDown={handleDown} onMouseMove={handleMove} onMouseUp={handleUp} onMouseLeave={handleUp} style={{border:'1px solid #ccc'}}></canvas>
    </div>
  );
}
