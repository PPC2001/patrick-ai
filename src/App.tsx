import React, { useState, useRef, useEffect } from "react";
import { Send, Bot, User, FileUp, Settings2, Loader2, Sparkles, Files, Info } from "lucide-react";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { ScrollArea } from "./components/ui/scroll-area";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "./components/ui/card";
import { chatApi, ragApi } from "./api/client";

type Message = {
  role: "user" | "assistant";
  content: string;
  sources?: string[];
};

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Hello! I am your local AI assistant. I can chat with you, or you can upload documents and switch to RAG mode to ask questions about them.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isRagMode, setIsRagMode] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setIsLoading(true);

    try {
      if (isRagMode) {
        const response = await ragApi.askQuestion(userMessage);
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: response.answer, sources: response.sources },
        ]);
      } else {
        const response = await chatApi.sendMessage(userMessage);
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: response.reply },
        ]);
      }
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, I encountered an error. Is the FastAPI backend and Ollama running?",
        },
      ]);
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const response = await ragApi.uploadDocument(file);
      setUploadedFiles((prev) => [...prev, response.filename]);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Document **${response.filename}** successfully analyzed and embedded (${response.chunks_processed} chunks). Switch to RAG mode to ask questions about it!`,
        },
      ]);
    } catch (error) {
       setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Error uploading document." },
      ]);
    } finally {
      setIsUploading(false);
      // Reset input
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      {/* Sidebar Layout */}
      <div className="w-80 border-r border-border bg-card p-4 flex flex-col justify-between hidden md:flex">
        <div>
          <div className="flex items-center gap-2 px-2 py-4 mb-6">
            <Sparkles className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-bold tracking-tight">Patrick AI</h1>
          </div>

          <Card className="bg-background/50 border-dashed border-2 mb-6 shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Knowledge Base</CardTitle>
              <CardDescription>Upload PDFs or TXTs for RAG</CardDescription>
            </CardHeader>
            <CardContent>
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept=".txt,.pdf,.md"
                onChange={handleFileUpload}
              />
              <Button
                variant="outline"
                className="w-full flex gap-2"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
              >
                {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
                {isUploading ? "Processing..." : "Upload Document"}
              </Button>
            </CardContent>
          </Card>

          <div className="px-2">
            <h3 className="text-sm font-medium mb-3 flex items-center gap-2 text-muted-foreground">
              <Files className="h-4 w-4" /> Available Documents
            </h3>
            {uploadedFiles.length === 0 ? (
              <p className="text-xs text-muted-foreground italic pl-6">No documents uploaded yet</p>
            ) : (
              <ul className="space-y-2">
                {uploadedFiles.map((file, i) => (
                  <li key={i} className="text-xs bg-secondary/50 px-3 py-2 rounded-md flex items-center gap-2 border border-border/50">
                    <span className="w-2 h-2 rounded-full bg-primary/80"></span>
                    <span className="truncate">{file}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="p-4 bg-secondary/30 rounded-xl space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Mode</span>
            <span className="text-xs text-muted-foreground bg-background px-2 py-1 rounded-md border">
              {isRagMode ? "Document QA" : "Standard Chat"}
            </span>
          </div>
          <Button
            variant={isRagMode ? "default" : "secondary"}
            className="w-full"
            onClick={() => setIsRagMode(!isRagMode)}
          >
            <Settings2 className="mr-2 h-4 w-4" />
            {isRagMode ? "Disable RAG Mode" : "Enable RAG Mode"}
          </Button>
        </div>
      </div>

      {/* Main Chat Layout */}
      <div className="flex-1 flex flex-col h-full bg-background relative">
        <header className="h-16 border-b flex items-center px-6 justify-between shrink-0">
          <div className="flex items-center gap-2">
            <h2 className="font-semibold">{isRagMode ? "Document Q&A" : "General Chat"}</h2>
            {isRagMode && <span className="flex h-2 w-2 rounded-full bg-primary animate-pulse ml-2" />}
          </div>
          <div className="text-xs text-muted-foreground flex items-center gap-1">
            <Info className="h-3 w-3" />
            Runs completely locally
          </div>
        </header>

        <ScrollArea className="flex-1 p-4 md:p-6 lg:px-12 xl:px-32">
          <div className="flex flex-col gap-6 max-w-4xl mx-auto pb-4">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex gap-4 ${message.role === "user" ? "flex-row-reverse" : "flex-row"}`}
              >
                <div
                  className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
                    message.role === "user" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
                  }`}
                >
                  {message.role === "user" ? <User size={16} /> : <Bot size={16} />}
                </div>
                <div
                  className={`flex flex-col gap-2 max-w-[80%] ${
                    message.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`px-4 py-3 rounded-2xl ${
                      message.role === "user"
                        ? "bg-primary text-primary-foreground rounded-tr-sm"
                        : "bg-secondary/50 text-secondary-foreground rounded-tl-sm border"
                    }`}
                  >
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
                  </div>
                  
                  {message.sources && message.sources.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-1">
                      {message.sources.map((source, i) => (
                        <span
                          key={i}
                          className="bg-accent text-accent-foreground text-[10px] px-2 py-1 rounded-full border border-border flex items-center gap-1 opacity-70"
                        >
                          <Files className="w-3 h-3" />
                          {source}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex gap-4">
                <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center shrink-0">
                  <Bot size={16} />
                </div>
                <div className="bg-secondary/50 border px-4 py-4 rounded-2xl rounded-tl-sm flex items-center gap-2">
                  <span className="w-2 h-2 bg-primary rounded-full animate-bounce"></span>
                  <span className="w-2 h-2 bg-primary rounded-full animate-bounce [animation-delay:0.2s]"></span>
                  <span className="w-2 h-2 bg-primary rounded-full animate-bounce [animation-delay:0.4s]"></span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        <div className="p-4 lg:px-12 xl:px-32 bg-background border-t">
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 max-w-4xl mx-auto relative group"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isRagMode ? "Ask a question about your documents..." : "Type a message..."}
              className="flex-1 rounded-full px-6 bg-card border-2 border-border focus-visible:border-primary pr-12 h-14"
              disabled={isLoading}
            />
            <Button
              type="submit"
              size="icon"
              disabled={isLoading || !input.trim()}
              className="rounded-full absolute right-2 h-10 w-10 transition-transform active:scale-95 group-focus-within:bg-primary"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
          <div className="text-center mt-3 text-xs text-muted-foreground mr-12">
            Powered by LangChain, Ollama, and FastAPI
          </div>
        </div>
      </div>
    </div>
  );
}
