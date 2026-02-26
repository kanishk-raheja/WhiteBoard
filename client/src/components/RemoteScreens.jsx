const RemoteScreens = ({ streams }) => {
  return (
    <div className="game-panel flex gap-3 overflow-x-auto border-x-0 border-b-0 px-3 py-2">
      {streams.map((item) => (
        <div key={item.socketId} className="w-44 shrink-0 rounded-xl border border-cyan-500/30 bg-black shadow-lg sm:w-56">
          <video
            className="h-24 w-full rounded-t-xl sm:h-32"
            autoPlay
            playsInline
            ref={(el) => {
              if (el && el.srcObject !== item.stream) {
                el.srcObject = item.stream;
              }
            }}
          />
          <p className="truncate rounded-b-xl border-t border-cyan-500/25 bg-black/90 px-2 py-1.5 text-xs font-medium text-cyan-100">{item.name || "Screen share"}</p>
        </div>
      ))}
    </div>
  );
};

export default RemoteScreens;
