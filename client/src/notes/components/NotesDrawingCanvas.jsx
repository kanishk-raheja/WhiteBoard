import { useEffect, useRef, useState } from "react";

const NotesDrawingCanvas = ({ value, onCommit, disabled }) => {
  const canvasRef = useRef(null);
  const [drawing, setDrawing] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (value) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.src = value;
    }
  }, [value]);

  const point = (event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };
  };

  const begin = (event) => {
    if (disabled) return;
    const ctx = canvasRef.current.getContext("2d");
    const p = point(event);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    setDrawing(true);
  };

  const draw = (event) => {
    if (!drawing || disabled) return;
    const ctx = canvasRef.current.getContext("2d");
    const p = point(event);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };

  const end = () => {
    if (!drawing || disabled) return;
    setDrawing(false);
    onCommit(canvasRef.current.toDataURL("image/png"));
  };

  return (
    <canvas
      ref={canvasRef}
      width={560}
      height={320}
      className="h-full w-full touch-none bg-white"
      onPointerDown={begin}
      onPointerMove={draw}
      onPointerUp={end}
      onPointerLeave={end}
    />
  );
};

export default NotesDrawingCanvas;
