import { useEffect, useMemo, useRef, useState } from "react";
import { drawStroke, getCanvasPoint } from "../utils/canvas";

const WhiteboardCanvas = ({
  tool,
  pencilType,
  color,
  strokeSize,
  eraserSize,
  strokes,
  setStrokes,
  setUndoneStrokes,
  socket,
  roomId
}) => {
  const canvasRef = useRef(null);
  const [drawing, setDrawing] = useState(false);
  const [points, setPoints] = useState([]);
  const activeSize = tool === "eraser" ? eraserSize : strokeSize;

  const tempStroke = useMemo(() => {
    if (!points.length) return null;
    return { points, color, size: activeSize, tool, pencilType };
  }, [points, color, activeSize, tool, pencilType]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = canvas.parentElement;
    const resize = () => {
      canvas.width = wrapper.clientWidth;
      canvas.height = wrapper.clientHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    strokes.forEach((stroke) => drawStroke(ctx, stroke));
    if (tempStroke) drawStroke(ctx, tempStroke);
  }, [strokes, tempStroke]);

  const begin = (event) => {
    const canvas = canvasRef.current;
    const point = getCanvasPoint(event, canvas);
    setDrawing(true);
    setPoints([point]);
  };

  const move = (event) => {
    if (!drawing) return;
    const canvas = canvasRef.current;
    const point = getCanvasPoint(event, canvas);
    setPoints((prev) => [...prev, point]);
  };

  const end = () => {
    if (!drawing || points.length === 0) return;

    const stroke = { points, color, size: activeSize, tool, pencilType };
    setStrokes((prev) => [...prev, stroke]);
    setUndoneStrokes([]);
    socket?.emit("whiteboard:draw", { roomId, stroke });

    setDrawing(false);
    setPoints([]);
  };

  return (
    <div
      className="relative h-full w-full border-l border-r border-slate-200/60 bg-white dark:border-slate-700"
      style={{
        backgroundImage:
          "linear-gradient(to right, rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.12) 1px, transparent 1px)",
        backgroundSize: "24px 24px"
      }}
    >
      <canvas
        ref={canvasRef}
        className="h-full w-full cursor-crosshair"
        onMouseDown={begin}
        onMouseMove={move}
        onMouseUp={end}
        onMouseLeave={end}
      />
    </div>
  );
};

export default WhiteboardCanvas;
