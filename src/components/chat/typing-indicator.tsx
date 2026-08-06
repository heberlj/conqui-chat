export function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm bg-tg-bubble-in px-4 py-3 shadow-sm">
        <span
          className="typing-dot h-2 w-2 rounded-full bg-tg-muted"
          style={{ animationDelay: "0ms" }}
        />
        <span
          className="typing-dot h-2 w-2 rounded-full bg-tg-muted"
          style={{ animationDelay: "200ms" }}
        />
        <span
          className="typing-dot h-2 w-2 rounded-full bg-tg-muted"
          style={{ animationDelay: "400ms" }}
        />
      </div>
    </div>
  );
}
