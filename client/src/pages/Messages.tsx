import { Sidebar } from "@/components/layout/Sidebar";
import { useConnections } from "@/hooks/use-connections";
import { useMessages, useSendMessage } from "@/hooks/use-messages";
import { useAuth } from "@/hooks/use-auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useState, useEffect } from "react";
import { Loader2, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

export default function Messages() {
  const { user } = useAuth();
  const { connections } = useConnections();
  const [selectedConnectionId, setSelectedConnectionId] = useState<string | null>(null);

  // Filter only accepted connections for messaging
  const activeConnections = connections?.filter(c => c.status === "accepted") || [];

  return (
    <div className="min-h-screen bg-[#FDF8F6] md:pl-64 flex">
      <Sidebar />
      
      {/* Chat List Sidebar */}
      <div className="w-80 border-r border-border bg-white flex flex-col h-screen fixed md:relative z-10">
        <div className="p-6 border-b border-border">
          <h2 className="font-display font-bold text-2xl text-foreground">Messages</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {activeConnections.map((conn) => (
            <div
              key={conn.id}
              onClick={() => setSelectedConnectionId(conn.otherUser.id)}
              className={cn(
                "p-4 flex items-center gap-4 cursor-pointer transition-colors border-b border-border/50 hover:bg-muted/50",
                selectedConnectionId === conn.otherUser.id && "bg-primary/5 border-l-4 border-l-primary"
              )}
            >
              <Avatar className="w-12 h-12">
                <AvatarImage src={conn.otherUser.profileImageUrl || undefined} />
                <AvatarFallback>{conn.otherUser.firstName?.[0]}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-sm text-foreground truncate">
                  {conn.otherUser.firstName} {conn.otherUser.lastName}
                </h4>
                <p className="text-xs text-muted-foreground truncate">
                  {conn.message || "Start a conversation"}
                </p>
              </div>
            </div>
          ))}
          {activeConnections.length === 0 && (
            <div className="p-8 text-center text-muted-foreground text-sm">
              No connections yet. Find someone to chat with!
            </div>
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col h-screen bg-white/50 relative">
        {selectedConnectionId ? (
          <ChatWindow otherUserId={selectedConnectionId} myId={user?.id || ""} />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
              <Send className="w-6 h-6 text-muted-foreground" />
            </div>
            <p>Select a conversation to start chatting</p>
          </div>
        )}
      </div>
    </div>
  );
}

function ChatWindow({ otherUserId, myId }: { otherUserId: string, myId: string }) {
  const { data: messages, isLoading } = useMessages(otherUserId);
  const { mutate: sendMessage, isPending } = useSendMessage();
  const [content, setContent] = useState("");

  // Scroll to bottom effect would go here

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!content.trim()) return;
    sendMessage(
      { receiverId: otherUserId, content },
      { onSuccess: () => setContent("") }
    );
  };

  if (isLoading) return <div className="flex-1 flex items-center justify-center"><Loader2 className="animate-spin" /></div>;

  return (
    <>
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages?.map((msg) => {
          const isMe = msg.senderId === myId;
          return (
            <div key={msg.id} className={cn("flex", isMe ? "justify-end" : "justify-start")}>
              <div className={cn(
                "max-w-[70%] rounded-2xl px-5 py-3 shadow-sm",
                isMe 
                  ? "bg-primary text-white rounded-br-none" 
                  : "bg-white border border-border rounded-bl-none text-foreground"
              )}>
                <p className="text-sm leading-relaxed">{msg.content}</p>
                <span className={cn(
                  "text-[10px] block mt-1 opacity-70",
                  isMe ? "text-primary-foreground" : "text-muted-foreground"
                )}>
                  {format(new Date(msg.createdAt || Date.now()), "h:mm a")}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={handleSend} className="p-4 bg-white border-t border-border flex gap-3">
        <input 
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 bg-muted/30 border-transparent focus:bg-white focus:border-primary/30 rounded-xl px-4 py-3 outline-none transition-all"
        />
        <button 
          type="submit"
          disabled={isPending || !content.trim()}
          className="bg-primary text-white p-3 rounded-xl hover:bg-primary/90 disabled:opacity-50 transition-colors shadow-lg shadow-primary/20"
        >
          {isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
        </button>
      </form>
    </>
  );
}
