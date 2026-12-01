import { useEffect, useRef, useState } from 'react'
import { Bot, Send, Trash2, Settings, Info, Mic } from 'lucide-react'
import { aiService } from '../services/aiService'
import { generateId } from '../utils/calculations'
import type { AIMessage } from '../types'
import { useNavigate } from 'react-router-dom'

function Message({ msg }: { msg: AIMessage }) {
  const isUser = msg.role === 'user'
  // Simple markdown-like rendering
  const formatted = msg.content
    .split('\n')
    .map((line, i) => {
      let el = line
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/`(.+?)`/g, '<code class="bg-gray-100 px-1 rounded text-xs">$1</code>')
      if (el.startsWith('•') || el.startsWith('-')) el = `<span class="ml-2 block">${el}</span>`
      if (el.startsWith('#')) el = `<strong class="block text-base">${el.replace(/^#+\s/, '')}</strong>`
      return `<span class="block leading-relaxed">${el || '&nbsp;'}</span>`
    })
    .join('')

  return (
    <div className={`flex gap-2.5 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${isUser ? 'bg-green-600' : 'bg-violet-600'}`}>
        {isUser ? <span className="text-white text-xs font-bold">U</span> : <Bot className="w-4 h-4 text-white" />}
      </div>
      <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${
        isUser ? 'bg-green-600 text-white rounded-tr-sm' : 'bg-white border border-gray-100 shadow-sm text-gray-800 rounded-tl-sm'
      }`}>
        <div dangerouslySetInnerHTML={{ __html: formatted }} className="space-y-0.5" />
        <p className={`text-xs mt-1.5 ${isUser ? 'text-green-100' : 'text-gray-400'}`}>
          {new Date(msg.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
    </div>
  )
}

const QUICK_QUESTIONS = [
  'How much milk was delivered today?',
  'Who has pending payments?',
  'How to calculate profit?',
  'How to save money?',
  'Give farming suggestions',
  'What is this month\'s income?',
  'Explain government schemes',
  'పాల వ్యాపారం ఎలా మెరుగుపరచాలి?',
]

export default function AIAssistant() {
  const navigate = useNavigate()
  const [messages, setMessages] = useState<AIMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingHistory, setLoadingHistory] = useState(true)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    aiService.getHistory().then(h => {
      if (h.length === 0) {
        setMessages([{
          id: generateId(),
          role: 'assistant',
          content: `🥛 **నమస్కారం! Hello!**\n\nI am your Smart Milk Business AI Assistant. I can help you with:\n\n• 📊 **Business data** - Today's deliveries, income, pending dues\n• 💰 **Business tips** - Save money, improve your business\n• 🌾 **Farming advice** - Crops, irrigation, government schemes\n• 📚 **General knowledge** - Calculations, computer basics\n• 🗣️ **Telugu & English** - Ask in any language!\n\nAsk me anything about your business or life!`,
          timestamp: new Date().toISOString(),
        }])
      } else { setMessages(h) }
      setLoadingHistory(false)
    })
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function sendMessage(text?: string) {
    const q = text || input.trim()
    if (!q || loading) return
    setInput('')

    const userMsg: AIMessage = { id: generateId(), role: 'user', content: q, timestamp: new Date().toISOString() }
    const updatedMessages = [...messages, userMsg]
    setMessages(updatedMessages)
    await aiService.saveMessage(userMsg)
    setLoading(true)

    try {
      const answer = await aiService.chat(q, messages)
      const aiMsg: AIMessage = { id: generateId(), role: 'assistant', content: answer, timestamp: new Date().toISOString() }
      setMessages(prev => [...prev, aiMsg])
      await aiService.saveMessage(aiMsg)
    } catch (err) {
      const errMsg: AIMessage = {
        id: generateId(), role: 'assistant',
        content: `❌ Error: ${(err as Error).message}\n\nCheck your AI settings or internet connection. I can still answer offline questions about your business data and general topics!`,
        timestamp: new Date().toISOString()
      }
      setMessages(prev => [...prev, errMsg])
      await aiService.saveMessage(errMsg)
    } finally { setLoading(false) }
  }

  async function clearHistory() {
    await aiService.clearHistory()
    setMessages([])
  }

  return (
    <div className="flex flex-col h-full" style={{ height: 'calc(100vh - 112px)' }}>
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-white border-b border-gray-100 flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-violet-600 rounded-full flex items-center justify-center">
            <Bot className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900">AI Assistant</p>
            <p className="text-xs text-gray-400">Telugu & English · Offline capable</p>
          </div>
        </div>
        <div className="flex gap-1">
          <button onClick={() => navigate('/settings')} className="p-2 hover:bg-gray-100 rounded-xl transition-colors" title="AI Settings">
            <Settings className="w-4 h-4 text-gray-500" />
          </button>
          <button onClick={clearHistory} className="p-2 hover:bg-red-50 rounded-xl transition-colors" title="Clear history">
            <Trash2 className="w-4 h-4 text-gray-400" />
          </button>
        </div>
      </div>

      {/* Info banner */}
      <div className="bg-violet-50 border-b border-violet-100 px-4 py-2 flex-shrink-0">
        <p className="text-xs text-violet-700 flex items-start gap-1.5">
          <Info className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
          Business queries work offline. For advanced AI, configure Ollama or API in Settings.
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto scrollbar-hide p-4 space-y-4 bg-gray-50">
        {loadingHistory ? (
          <div className="flex items-center justify-center h-32">
            <div className="w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          messages.map(m => <Message key={m.id} msg={m} />)
        )}
        {loading && (
          <div className="flex gap-2.5">
            <div className="w-8 h-8 rounded-full bg-violet-600 flex items-center justify-center flex-shrink-0">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <div className="bg-white border border-gray-100 shadow-sm rounded-2xl rounded-tl-sm px-4 py-3">
              <div className="flex gap-1.5">
                <div className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick questions */}
      {messages.length <= 1 && (
        <div className="px-4 py-2 bg-white border-t border-gray-100 flex-shrink-0">
          <p className="text-xs font-semibold text-gray-500 mb-2">Quick Questions:</p>
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
            {QUICK_QUESTIONS.map(q => (
              <button key={q} onClick={() => sendMessage(q)} className="flex-shrink-0 px-3 py-1.5 bg-violet-50 text-violet-700 border border-violet-200 rounded-full text-xs font-medium hover:bg-violet-100 transition-colors whitespace-nowrap">
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="bg-white border-t border-gray-200 px-4 py-3 flex-shrink-0 flex gap-2">
        <input
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
          placeholder="Ask anything in English or Telugu..."
          disabled={loading}
          className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent disabled:opacity-60 bg-gray-50"
        />
        <button
          onClick={() => sendMessage()}
          disabled={loading || !input.trim()}
          className="w-11 h-11 bg-violet-600 text-white rounded-xl flex items-center justify-center hover:bg-violet-700 disabled:opacity-40 transition-colors shadow-sm flex-shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
