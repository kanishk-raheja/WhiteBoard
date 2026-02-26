import { useEffect, useRef, useState } from "react";

const ChatPanel = ({ messages, onSend }) => {
  const [text, setText] = useState("");
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const submit = (event) => {
    event.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim());
    setText("");
  };

  return (
    <section className="flex min-h-40 flex-1 flex-col border-b border-cyan-500/20 lg:h-[45%] lg:min-h-0">
      <h3 className="px-3 py-3 text-sm font-semibold">Chat</h3>
      <div className="flex-1 space-y-2 overflow-y-auto px-3 pb-2 text-sm">
        {!messages.length ? <p className="text-xs text-cyan-100/55">No messages yet.</p> : null}
        {messages.map((msg) => {
          const sender = msg.sender?.name || msg.sender?.email || "User";
          return (
            <div key={msg._id || msg.createdAt + msg.content} className="rounded-xl border border-cyan-500/20 bg-slate-900/55 px-3 py-2">
              <p className="mb-1 text-xs font-semibold text-cyan-300/75">{sender}</p>
              <p className="text-sm leading-relaxed">{msg.content}</p>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
      <form onSubmit={submit} className="flex gap-2 border-t border-cyan-500/20 p-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type message"
          className="flex-1 rounded-xl border border-cyan-500/30 bg-slate-900/75 px-3 py-2 text-sm text-cyan-100 placeholder:text-cyan-300/45"
        />
        <button className="game-btn rounded-xl px-3 py-1 text-sm font-semibold">Send</button>
      </form>
    </section>
  );
};

export default ChatPanel;
