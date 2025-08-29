import { useState } from "react";
import OpenAI from "openai";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useLocalStorage } from "@uidotdev/usehooks";

const openai = new OpenAI({
  baseURL: "http://localhost:5173/api/v1",
  apiKey: "random",
  dangerouslyAllowBrowser: true,
});

function isBotMessage(chatMessage) {
  return chatMessage.role === "assistant";
}

function App() {
  const [message, setMessage] = useState("");
  const [chatHistory, setChatHistory] = useLocalStorage("chatHistory", []);
  const [generatingBotMessage, setGeneratingBotMessage] = useState({
    role: "assistant",
    content: "",
  });

  const submitForm = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;

    const userMessage = { role: "user", content: message };
    setGeneratingBotMessage({
      role: "assistant",
      content: "⏳ Vui lòng chờ bot trả lời...",
    });

    // build local history snapshot
    const baseHistory = [...chatHistory, userMessage];
    setChatHistory(baseHistory);
    setMessage("");

    // call API with correct messages (no placeholder)
    try {
      const chatCompletion = await openai.chat.completions.create({
        messages: baseHistory,
        model: "openai/gpt-oss-20b",
        stream: true,
      });

      setGeneratingBotMessage({
        role: "assistant",
        content: "",
      });
      let content = "";
      for await (const chunk of chatCompletion) {
        content += chunk.choices[0]?.delta?.content || "";

        // update using baseHistory to maintain full history
        setGeneratingBotMessage({
          role: "assistant",
          content: content,
        });
      }

      setChatHistory([
        ...baseHistory,
        {
          role: "assistant",
          content: content,
        },
      ]);
      setGeneratingBotMessage({
        role: "assistant",
        content: "",
      });
    } catch {
      setGeneratingBotMessage({
        role: "assistant",
        content: "X Lỗi khi gọi API",
      });
    }
  };

  const resetHistory = () => {
    setChatHistory([]);
  };

  const generateMessage = (chatMessage, index) => {
    return (
      <div
        key={index}
        className={`mb-2 ${
          isBotMessage(chatMessage) ? "text-left" : "text-right"
        }`}
      >
        <p className="text-gray-500 text-xs mb-1">
          {isBotMessage(chatMessage) ? "🤖 Bot" : "🙋‍♂️ You"}
        </p>
        <div
          className={`p-3 rounded-2xl inline-block max-w-[80%] ${
            isBotMessage(chatMessage) ? "bg-green-100" : "bg-blue-100"
          }`}
        >
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {chatMessage.content}
          </ReactMarkdown>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-gray-100 h-screen flex flex-col">
      <div className="container mx-auto p-4 flex flex-col h-full max-w-2xl">
        <h1 className="text-2xl font-bold mb-4">
          💬 ChatUI với React + OpenAI
        </h1>

        <form className="flex" onSubmit={submitForm}>
          <input
            type="text"
            placeholder="Nhập tin nhắn..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="flex-grow p-2 rounded-l border border-gray-300"
          />
          <button
            type="submit"
            className="bg-blue-500 text-white px-4 py-2 rounded-r hover:bg-blue-600"
          >
            Gửi
          </button>
          <button
            type="button"
            className="bg-red-500 text-white px-4 py-2 rounded-r hover:bg-red-600"
            onClick={resetHistory}
          >
            Reset
          </button>
        </form>

        <div className="flex-grow overflow-y-auto mt-4 bg-white rounded shadow p-4 space-y-4">
          {chatHistory.map((chatMessage, i) => generateMessage(chatMessage, i))}
          {generatingBotMessage.content &&
            generateMessage(generatingBotMessage, chatHistory.length)}
        </div>
      </div>
    </div>
  );
}

export default App;
