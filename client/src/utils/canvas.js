export const getCanvasPoint = (event, canvas) => {
  const rect = canvas.getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top
  };
};

export const drawStroke = (ctx, stroke) => {
  if (!stroke?.points?.length) return;

  ctx.save();
  ctx.lineWidth = stroke.size;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  if (stroke.tool === "eraser") {
    ctx.globalCompositeOperation = "destination-out";
    ctx.strokeStyle = "rgba(0,0,0,1)";
  } else {
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = stroke.color;

    switch (stroke.pencilType || "classic") {
      case "marker":
        ctx.globalAlpha = 0.35;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        break;
      case "calligraphy":
        ctx.lineCap = "square";
        ctx.lineJoin = "miter";
        break;
      case "dotted":
        ctx.setLineDash([1, Math.max(2, stroke.size * 1.8)]);
        break;
      default:
        break;
    }
  }

  ctx.beginPath();
  const [first, ...rest] = stroke.points;
  ctx.moveTo(first.x, first.y);
  rest.forEach((p) => ctx.lineTo(p.x, p.y));
  if (stroke.points.length === 1) {
    ctx.lineTo(first.x + 0.1, first.y + 0.1);
  }
  ctx.stroke();
  ctx.restore();
};
