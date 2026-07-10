'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Bot,
  Clock3,
  Code2,
  Lightbulb,
  Menu,
  MessageSquare,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
  Copy,
  Check,
  Trash2,
  Palette,
  Paperclip,
  Mic,
} from 'lucide-react'
import Image from 'next/image'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
}

interface ChatSession {
  id: string
  title: string
  messages: Message[]
  updatedAt: number
}

// Global themes configuration
const themes = [
  { id: 'royal', name: 'Royal Velvet', color: 'bg-indigo-500 shadow-indigo-500/30' },
  { id: 'ocean', name: 'Ocean Breeze', color: 'bg-cyan-500 shadow-cyan-500/30' },
  { id: 'cyberpunk', name: 'Cyberpunk Aura', color: 'bg-pink-500 shadow-pink-500/30' },
  { id: 'forest', name: 'Forest Bloom', color: 'bg-emerald-500 shadow-emerald-500/30' },
  { id: 'sunset', name: 'Sunset Glow', color: 'bg-orange-500 shadow-orange-500/30' },
] as const

// Copy to Clipboard helper component
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy text:', err)
    }
  }

  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-400 transition-all duration-200 hover:border-white/20 hover:bg-white/10 hover:text-white cursor-pointer"
      title="Copy to clipboard"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-400 animate-scale-in" />
          <span className="text-emerald-400 font-medium">Copied!</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          <span>Copy</span>
        </>
      )}
    </button>
  )
}

// Markdown-like code block parsing
interface ContentPart {
  type: 'text' | 'code'
  content: string
  language?: string
}

function parseMessageContent(text: string): ContentPart[] {
  const parts: ContentPart[] = []
  const regex = /```(\w*)\n([\s\S]*?)```/g
  let lastIndex = 0
  let match

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({
        type: 'text',
        content: text.slice(lastIndex, match.index),
      })
    }
    parts.push({
      type: 'code',
      language: match[1] || 'code',
      content: match[2],
    })
    lastIndex = regex.lastIndex
  }

  if (lastIndex < text.length) {
    parts.push({
      type: 'text',
      content: text.slice(lastIndex),
    })
  }

  return parts
}

// Simple regex code syntax highlighter
function highlightCode(code: string, language: string = '') {
  const lang = language.toLowerCase()
  
  let escaped = code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

  if (['javascript', 'js', 'typescript', 'ts', 'json'].includes(lang)) {
    // Keywords
    escaped = escaped.replace(
      /\b(const|let|var|function|return|import|export|from|default|class|extends|if|else|for|while|try|catch|finally|async|await|new|this|typeof|instanceof|switch|case|break|continue|null|undefined|true|false)\b/g,
      '<span class="text-indigo-400 font-semibold">$1</span>'
    )
    // Strings
    escaped = escaped.replace(/(["'`])(.*?)\1/g, '<span class="text-emerald-300">$1$2$1</span>')
    // Comments
    escaped = escaped.replace(/(\/\/.*)/g, '<span class="text-slate-500 italic">$1</span>')
    // Functions
    escaped = escaped.replace(/\b(\w+)(?=\()/g, '<span class="text-cyan-300">$1</span>')
  } else if (['python', 'py'].includes(lang)) {
    // Keywords
    escaped = escaped.replace(
      /\b(def|class|return|import|from|as|if|elif|else|for|while|try|except|finally|with|in|is|not|and|or|lambda|None|True|False|self)\b/g,
      '<span class="text-indigo-400 font-semibold">$1</span>'
    )
    // Strings
    escaped = escaped.replace(/(["'])(.*?)\1/g, '<span class="text-emerald-300">$1$2$1</span>')
    // Comments
    escaped = escaped.replace(/(#.*)/g, '<span class="text-slate-500 italic">$1</span>')
    // Functions
    escaped = escaped.replace(/\b(\w+)(?=\()/g, '<span class="text-cyan-300">$1</span>')
  } else if (['html', 'css'].includes(lang)) {
    escaped = escaped.replace(/(&lt;\/?[a-zA-Z0-9:-]+&gt;)/g, '<span class="text-indigo-400 font-semibold">$1</span>')
    escaped = escaped.replace(/\b([a-zA-Z-]+)(?=\s*:)/g, '<span class="text-cyan-300">$1</span>')
    escaped = escaped.replace(/(["'])(.*?)\1/g, '<span class="text-emerald-300">$1$2$1</span>')
  } else {
    // Fallback simple highlight
    escaped = escaped.replace(
      /\b(if|else|for|while|return|function|class|import|def|var|const|let|print|log)\b/g,
      '<span class="text-indigo-400 font-semibold">$1</span>'
    )
    escaped = escaped.replace(/(["'])(.*?)\1/g, '<span class="text-emerald-300">$1$2$1</span>')
  }

  return <code dangerouslySetInnerHTML={{ __html: escaped }} />
}

// Custom lightweight Markdown-like renderer for headings, lists, bold, and spacing
function renderTextWithMarkdown(text: string) {
  const formatInlineStyles = (str: string): string => {
    let formatted = str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')

    // Bold: **text** or __text__
    formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    formatted = formatted.replace(/__(.*?)__/g, '<strong>$1</strong>')

    // Italic: *text* or _text_
    formatted = formatted.replace(/\*(.*?)\*/g, '<em>$1</em>')
    formatted = formatted.replace(/_(.*?)_/g, '<em>$1</em>')

    // Inline code: `code`
    formatted = formatted.replace(
      /`(.*?)`/g,
      '<code class="px-1.5 py-0.5 rounded bg-white/10 text-theme-accent font-mono text-[13px] border border-white/5">$1</code>'
    )

    return formatted
  }

  const lines = text.split('\n')
  const renderedElements: React.ReactNode[] = []
  let currentList: React.ReactNode[] = []
  let listType: 'ul' | 'ol' | null = null
  let keyCounter = 0

  const flushList = () => {
    if (currentList.length > 0) {
      if (listType === 'ul') {
        renderedElements.push(
          <ul key={`ul-${keyCounter++}`} className="list-disc pl-5 my-2.5 space-y-1.5 text-slate-300">
            {currentList}
          </ul>
        )
      } else {
        renderedElements.push(
          <ol key={`ol-${keyCounter++}`} className="list-decimal pl-5 my-2.5 space-y-1.5 text-slate-300">
            {currentList}
          </ol>
        )
      }
      currentList = []
      listType = null
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const trimmed = line.trim()

    // 1. Heading 1: # Header
    if (trimmed.startsWith('# ')) {
      flushList()
      const content = trimmed.substring(2)
      renderedElements.push(
        <h1 key={`h1-${keyCounter++}`} className="text-xl font-bold text-white mt-4 mb-2 first:mt-0 tracking-tight" dangerouslySetInnerHTML={{ __html: formatInlineStyles(content) }} />
      )
    }
    // 2. Heading 2: ## Header
    else if (trimmed.startsWith('## ')) {
      flushList()
      const content = trimmed.substring(3)
      renderedElements.push(
        <h2 key={`h2-${keyCounter++}`} className="text-lg font-bold text-white mt-3.5 mb-2 first:mt-0 tracking-tight" dangerouslySetInnerHTML={{ __html: formatInlineStyles(content) }} />
      )
    }
    // 3. Heading 3: ### Header
    else if (trimmed.startsWith('### ')) {
      flushList()
      const content = trimmed.substring(4)
      renderedElements.push(
        <h3 key={`h3-${keyCounter++}`} className="text-base font-bold text-white mt-3 mb-1.5 first:mt-0 tracking-tight" dangerouslySetInnerHTML={{ __html: formatInlineStyles(content) }} />
      )
    }
    // 4. Heading 4: #### Header
    else if (trimmed.startsWith('#### ')) {
      flushList()
      const content = trimmed.substring(5)
      renderedElements.push(
        <h4 key={`h4-${keyCounter++}`} className="text-sm font-bold text-white mt-3 mb-1 first:mt-0 tracking-tight" dangerouslySetInnerHTML={{ __html: formatInlineStyles(content) }} />
      )
    }
    // 5. Unordered List item: - item or * item
    else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const content = trimmed.substring(2)
      if (listType !== 'ul') {
        flushList()
        listType = 'ul'
      }
      currentList.push(
        <li key={`li-${keyCounter++}`} className="leading-relaxed" dangerouslySetInnerHTML={{ __html: formatInlineStyles(content) }} />
      )
    }
    // 6. Ordered List item: 1. item
    else if (/^\d+\.\s/.test(trimmed)) {
      const match = trimmed.match(/^(\d+)\.\s(.*)/)
      const content = match ? match[2] : trimmed
      if (listType !== 'ol') {
        flushList()
        listType = 'ol'
      }
      currentList.push(
        <li key={`li-${keyCounter++}`} className="leading-relaxed" dangerouslySetInnerHTML={{ __html: formatInlineStyles(content) }} />
      )
    }
    // 7. Empty Line
    else if (trimmed === '') {
      flushList()
      renderedElements.push(<div key={`spacer-${keyCounter++}`} className="h-2" />)
    }
    // 8. Regular paragraph
    else {
      flushList()
      renderedElements.push(
        <p key={`p-${keyCounter++}`} className="leading-relaxed text-slate-200" dangerouslySetInnerHTML={{ __html: formatInlineStyles(line) }} />
      )
    }
  }

  flushList()
  return <div className="space-y-2">{renderedElements}</div>
}

export default function NimbusChatBot() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [theme, setTheme] = useState<'royal' | 'ocean' | 'cyberpunk' | 'forest' | 'sunset'>('royal')
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  const [isFocused, setIsFocused] = useState(false)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  // Handle auto-scroll
  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Handle textarea autosize
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = 'auto'
      inputRef.current.style.height = `${Math.min(inputRef.current.scrollHeight, 140)}px`
    }
  }, [input])

  // Initial SSR-safe load from localStorage
  useEffect(() => {
    setMounted(true)
    const storedTheme = localStorage.getItem('nimbus-theme') as any
    if (storedTheme) setTheme(storedTheme)

    const storedSessions = localStorage.getItem('nimbus-sessions')
    if (storedSessions) {
      try {
        setSessions(JSON.parse(storedSessions))
      } catch (e) {
        console.error('Error parsing stored sessions:', e)
      }
    }

    const storedSessionId = localStorage.getItem('nimbus-current-session-id')
    if (storedSessionId) setCurrentSessionId(storedSessionId)

    const storedCurrentChat = localStorage.getItem('nimbus-current-chat')
    if (storedCurrentChat) {
      try {
        setMessages(JSON.parse(storedCurrentChat))
      } catch (e) {
        console.error('Error parsing stored current chat:', e)
      }
    }
  }, [])

  // Save current active theme
  useEffect(() => {
    if (mounted) {
      localStorage.setItem('nimbus-theme', theme)
    }
  }, [theme, mounted])

  // Save current active chat messages
  useEffect(() => {
    if (mounted) {
      localStorage.setItem('nimbus-current-chat', JSON.stringify(messages))
    }
  }, [messages, mounted])

  // Sync active conversation into history sessions
  useEffect(() => {
    if (!mounted || messages.length === 0) return

    setSessions((prev) => {
      const sessionId = currentSessionId || Date.now().toString()
      
      if (!currentSessionId) {
        setCurrentSessionId(sessionId)
        localStorage.setItem('nimbus-current-session-id', sessionId)
      }

      const firstMsg = messages[0]?.content || 'New Chat'
      const title = firstMsg.length > 36 ? `${firstMsg.slice(0, 36)}...` : firstMsg

      const updatedSession: ChatSession = {
        id: sessionId,
        title,
        messages,
        updatedAt: Date.now(),
      }

      const existingIdx = prev.findIndex((s) => s.id === sessionId)
      let updated: ChatSession[]
      
      if (existingIdx >= 0) {
        updated = [...prev]
        updated[existingIdx] = updatedSession
      } else {
        updated = [updatedSession, ...prev]
      }

      localStorage.setItem('nimbus-sessions', JSON.stringify(updated))
      return updated
    })
  }, [messages, currentSessionId, mounted])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [...messages, userMessage] }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to get response' }))
        throw new Error(errorData.error || 'Failed to get response')
      }

      const reader = response.body?.getReader()
      const decoder = new TextDecoder()
      let fullResponse = ''

      if (reader) {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          fullResponse += decoder.decode(value, { stream: true })
        }
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: fullResponse.trim() || 'Sorry, I could not generate a response.',
      }

      setMessages((prev) => [...prev, assistantMessage])
    } catch (error) {
      console.error('Error:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleNewChat = () => {
    setMessages([])
    setCurrentSessionId(null)
    localStorage.setItem('nimbus-current-chat', '[]')
    localStorage.removeItem('nimbus-current-session-id')
    setIsSidebarOpen(false)
  }

  const handleSelectSession = (session: ChatSession) => {
    setCurrentSessionId(session.id)
    localStorage.setItem('nimbus-current-session-id', session.id)
    setMessages(session.messages)
    setIsSidebarOpen(false)
  }

  const handleDeleteSession = (e: React.MouseEvent, sessionId: string) => {
    e.stopPropagation()
    const updated = sessions.filter((s) => s.id !== sessionId)
    setSessions(updated)
    localStorage.setItem('nimbus-sessions', JSON.stringify(updated))

    if (currentSessionId === sessionId) {
      setMessages([])
      setCurrentSessionId(null)
      localStorage.setItem('nimbus-current-chat', '[]')
      localStorage.removeItem('nimbus-current-session-id')
    }
  }

  const handleClearHistory = () => {
    if (window.confirm('Are you sure you want to clear all chat history?')) {
      setSessions([])
      setMessages([])
      setCurrentSessionId(null)
      localStorage.setItem('nimbus-sessions', '[]')
      localStorage.setItem('nimbus-current-chat', '[]')
      localStorage.removeItem('nimbus-current-session-id')
    }
  }

  const cycleTheme = () => {
    const list = ['royal', 'ocean', 'cyberpunk', 'forest', 'sunset'] as const
    const nextIdx = (list.indexOf(theme) + 1) % list.length
    setTheme(list[nextIdx])
  }

  const suggestions = useMemo(
    () => [
      { icon: Lightbulb, title: 'Strategy', text: 'Explain quantum computing in simple terms.' },
      { icon: Code2, title: 'Code Helper', text: 'Write a clean Python function for data validation.' },
      { icon: MessageSquare, title: 'Summarize', text: 'Turn this article into a crisp executive summary.' },
      { icon: Sparkles, title: 'Creative', text: 'Brainstorm 5 unique features for an AI productivity app.' },
    ],
    [],
  )

  return (
    <div
      className={`theme-${theme} relative flex h-[100dvh] w-full overflow-hidden text-foreground bg-[radial-gradient(circle_at_top_left,_var(--theme-gradient-bg1),_transparent_35%),radial-gradient(circle_at_top_right,_var(--theme-gradient-bg2),_transparent_30%),linear-gradient(180deg,_#050b14_0%,_#070e1b_42%,_#091222_100%)] transition-colors duration-500`}
    >
      {/* Floating Ambient Glowing Orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-30 select-none">
        <div className="absolute -left-[10%] -top-[10%] h-[35rem] w-[35rem] rounded-full bg-gradient-to-br from-theme-primary/20 to-theme-secondary/5 blur-[120px] animate-float-left" />
        <div className="absolute -right-[5%] top-[20%] h-[30rem] w-[30rem] rounded-full bg-gradient-to-br from-theme-secondary/15 to-theme-tertiary/5 blur-[100px] animate-float-right" />
        <div className="absolute -left-[5%] bottom-[10%] h-[40rem] w-[40rem] rounded-full bg-gradient-to-br from-theme-tertiary/10 to-theme-primary/5 blur-[130px] animate-float" />
      </div>
      {/* Sidebar */}
      <aside
        className={`${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } fixed left-0 top-0 z-40 h-[100dvh] w-[86vw] max-w-sm transform border-r border-white/10 bg-slate-950/95 backdrop-blur-xl shadow-[0_20px_80px_rgba(0,0,0,0.55)] transition-transform duration-300 ease-in-out md:static md:z-10 md:w-[22rem] md:translate-x-0 md:bg-slate-950/45`}
      >
        <div className="flex h-full flex-col">
          {/* Logo Section */}
          <div className="border-b border-white/10 px-5 py-5">
            <div className="flex items-center gap-3">
              <div className="relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl ring-2 ring-theme-primary/30 shadow-[0_0_15px_rgba(0,0,0,0.2)] bg-slate-900">
                <Image src="/logo.jpg" alt="Nimbus Logo" width={48} height={48} className="h-full w-full object-cover" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-semibold tracking-tight text-white">Nimbus</h1>
                  <span className="rounded-full border border-theme-primary/20 bg-theme-primary/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.15em] text-theme-accent">
                    Active
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 font-medium">Premium AI Assistant</p>
              </div>
            </div>
          </div>

          {/* Theme Customizer Selector */}
          <div className="border-b border-white/10 px-5 py-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mb-2.5">
              Select Workspace Theme
            </p>
            <div className="flex items-center gap-2.5">
              {themes.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTheme(t.id)}
                  title={t.name}
                  className={`group relative flex h-6.5 w-6.5 items-center justify-center rounded-full border transition-all duration-300 cursor-pointer ${
                    theme === t.id
                      ? 'border-white scale-110 shadow-lg'
                      : 'border-white/10 hover:border-white/30 hover:scale-105'
                  }`}
                >
                  <span className={`h-4.5 w-4.5 rounded-full ${t.color} block shadow-sm`} />
                </button>
              ))}
            </div>
          </div>

          {/* New Chat Button */}
          <div className="p-5">
            <button
              onClick={handleNewChat}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-theme-primary to-theme-secondary px-4 py-3.5 font-semibold text-white shadow-[0_10px_25px_rgba(0,0,0,0.15)] shadow-theme-primary/25 hover:shadow-theme-primary/35 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 cursor-pointer"
            >
              <Plus className="h-5 w-5" />
              New Conversation
            </button>
          </div>

          {/* Chat History Sessions */}
          <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-4 scrollbar-hide">
            {sessions.length > 0 ? (
              <>
                <div className="flex items-center gap-2 px-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                  <Clock3 className="h-3.5 w-3.5" />
                  Recent Chats
                </div>
                <div className="space-y-2">
                  {sessions.map((session) => (
                    <div
                      key={session.id}
                      onClick={() => handleSelectSession(session)}
                      className={`group relative flex w-full items-center justify-between gap-2 rounded-2xl border px-4 py-3.5 text-left text-sm transition-all duration-200 cursor-pointer ${
                        currentSessionId === session.id
                          ? 'border-theme-primary/30 bg-theme-primary/10 text-white'
                          : 'border-white/5 bg-white/5 text-slate-300 hover:border-white/10 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <span className="block truncate pr-6 font-medium max-w-[210px]">{session.title}</span>
                      <button
                        onClick={(e) => handleDeleteSession(e, session.id)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-red-400 transition-colors opacity-100 sm:opacity-0 group-hover:opacity-100 cursor-pointer"
                        title="Delete chat"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="pt-2">
                  <button
                    onClick={handleClearHistory}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-2.5 text-xs font-semibold text-red-400 transition-all duration-200 hover:bg-red-500/10 hover:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear Chat History
                  </button>
                </div>
              </>
            ) : (
              <div className="flex h-36 flex-col items-center justify-center rounded-2xl border border-white/5 bg-white/2 p-4 text-center">
                <MessageSquare className="h-6 w-6 text-slate-500 mb-2" />
                <p className="text-xs font-medium text-slate-400">No previous sessions</p>
                <p className="text-[10px] text-slate-500 mt-1">Chats will appear here</p>
              </div>
            )}
          </div>

          {/* Close Button for Mobile / Sidebar Footer */}
          <div className="border-t border-white/10 p-4 flex items-center justify-between bg-slate-950/20">
            <span className="text-[10px] text-slate-500 font-medium">Nimbus AI v1.0.0</span>
            <span className="text-[10px] text-slate-500 font-medium">By Rohan Bin Ejaz</span>
            
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="p-1.5 text-slate-400 hover:text-white transition-colors md:hidden cursor-pointer rounded-lg border border-white/10"
              title="Close Menu"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Chat Area */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col min-h-0">
        {/* Header */}
        <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/30 px-4 py-3.5 backdrop-blur-xl sm:px-6">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsSidebarOpen(true)}
                aria-label="Open sidebar"
                className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-white transition-colors hover:bg-white/10 md:hidden cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>
              
              <div className="flex items-center gap-3">
                <div className="hidden sm:flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-slate-950/40">
                  <Image src="/logo.jpg" alt="Nimbus" width={40} height={40} className="h-full w-full object-cover" />
                </div>
                <div>
                  <h1 className="text-base font-semibold text-white tracking-tight flex items-center gap-2">
                    Nimbus Assistant
                  </h1>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-theme-accent">
                    Professional AI Workspace
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {/* Desktop Theme Dots in Header */}
              <div className="hidden items-center gap-2 border-r border-white/10 pr-3 sm:flex">
                {themes.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTheme(t.id)}
                    title={t.name}
                    className={`h-5 w-5 rounded-full border transition-all duration-200 flex items-center justify-center cursor-pointer ${
                      theme === t.id ? 'border-white scale-110' : 'border-white/10 hover:border-white/30'
                    }`}
                  >
                    <span className={`h-3.5 w-3.5 rounded-full ${t.color}`} />
                  </button>
                ))}
              </div>

              {/* Mobile Cycle Theme Button */}
              <button
                onClick={cycleTheme}
                title="Change Theme"
                className="flex items-center justify-center rounded-xl border border-white/10 bg-white/5 p-2.5 text-slate-300 transition-colors hover:text-white sm:hidden cursor-pointer"
              >
                <Palette className="h-4 w-4" />
              </button>

              <button
                onClick={handleNewChat}
                className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-slate-200 hover:border-white/20 hover:bg-white/10 transition-all duration-200 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>
          </div>
        </header>

        {/* Messages Container */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 sm:px-6 sm:py-6 scrollbar-hide">
          <div className="mx-auto flex min-h-full w-full max-w-5xl flex-col gap-6">
            {messages.length === 0 ? (
              <div className="flex min-h-full flex-col items-center justify-center gap-6 py-6 text-center animate-fade-in lg:gap-8 max-w-4xl mx-auto">
                {/* Visual breathing pulse orb */}
                <div className="relative animate-float">
                  {/* Glowing background aura */}
                  <div className="absolute inset-0 rounded-[2.5rem] bg-gradient-to-tr from-theme-primary/30 to-theme-secondary/20 blur-3xl" />
                  
                  {/* Rotating gradient ring */}
                  <div className="absolute -inset-1 rounded-[2.5rem] bg-gradient-to-r from-theme-primary via-theme-secondary to-theme-tertiary opacity-70 blur-[1px] animate-rotate-slow" />
                  
                  {/* Central static logo box */}
                  <div className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-[2.25rem] border border-white/10 bg-slate-950 p-2 shadow-[0_20px_60px_rgba(0,0,0,0.6)] sm:h-28 sm:w-28">
                    <Image src="/logo.jpg" alt="Nimbus" width={110} height={110} className="h-full w-full rounded-[1.6rem] object-cover" />
                  </div>
                </div>

                <div className="max-w-2xl space-y-3 px-2">
                  <h2 className="text-balance text-2xl font-bold tracking-tight text-white sm:text-4xl">
                    Welcome to Nimbus
                  </h2>
                  <p className="mx-auto max-w-lg text-sm leading-relaxed text-slate-300">
                    Your ultimate professional AI assistant. Toggle themes, keep track of session logs, copy source codes instantly, and interact seamlessly.
                  </p>
                </div>

                {/* Capabilities grid */}
                <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {/* Card 1: Capabilities */}
                  <div className="rounded-3xl border border-white/10 bg-slate-950/20 p-5 text-left backdrop-blur-sm shadow-xl">
                    <div className="flex items-center gap-2.5 text-white font-semibold mb-3">
                      <div className="rounded-xl border border-white/10 bg-white/5 p-2 text-theme-accent">
                        <Sparkles className="h-4.5 w-4.5" />
                      </div>
                      Capabilities
                    </div>
                    <ul className="space-y-2.5 text-sm text-slate-400">
                      <li className="flex items-start gap-2">
                        <span className="text-theme-accent mt-1">•</span>
                        <span>Contextual understanding during long conversation threads.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-theme-accent mt-1">•</span>
                        <span>Elegant syntax highlighted code output with copy-code tools.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-theme-accent mt-1">•</span>
                        <span>Intelligent strategies, executive summaries, and analyses.</span>
                      </li>
                    </ul>
                  </div>

                  {/* Card 2: Examples */}
                  <div className="rounded-3xl border border-white/10 bg-slate-950/20 p-5 text-left backdrop-blur-sm shadow-xl">
                    <div className="flex items-center gap-2.5 text-white font-semibold mb-3">
                      <div className="rounded-xl border border-white/10 bg-white/5 p-2 text-theme-accent">
                        <Lightbulb className="h-4.5 w-4.5" />
                      </div>
                      Examples
                    </div>
                    <ul className="space-y-2.5 text-sm text-slate-400">
                      <li className="flex items-start gap-2">
                        <span className="text-theme-accent mt-1">•</span>
                        <span>"Explain quantum computing in simple terms."</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-theme-accent mt-1">•</span>
                        <span>"Write a python script to parse logs."</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-theme-accent mt-1">•</span>
                        <span>"Summarize the history of AI in 3 points."</span>
                      </li>
                    </ul>
                  </div>

                  {/* Card 3: Limitations */}
                  <div className="rounded-3xl border border-white/10 bg-slate-950/20 p-5 text-left backdrop-blur-sm shadow-xl sm:col-span-2 lg:col-span-1">
                    <div className="flex items-center gap-2.5 text-white font-semibold mb-3">
                      <div className="rounded-xl border border-white/10 bg-white/5 p-2 text-red-400/80">
                        <ShieldCheck className="h-4.5 w-4.5" />
                      </div>
                      Limitations
                    </div>
                    <ul className="space-y-2.5 text-sm text-slate-400">
                      <li className="flex items-start gap-2">
                        <span className="text-red-400/60 mt-1">•</span>
                        <span>May occasionally produce incorrect logic or facts.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-red-400/60 mt-1">•</span>
                        <span>No direct access to the live internet databases.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-red-400/60 mt-1">•</span>
                        <span>Limited context size for extremely large documents.</span>
                      </li>
                    </ul>
                  </div>
                </div>

                {/* Suggestion Cards */}
                <div className="w-full space-y-3">
                  <div className="text-left px-1">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 flex items-center gap-1.5">
                      <Zap className="h-3.5 w-3.5 text-theme-accent" />
                      Quick Suggestions
                    </p>
                  </div>
                  <div className="grid w-full grid-cols-1 gap-3.5 sm:grid-cols-2">
                    {suggestions.map((suggestion) => (
                      <button
                        key={suggestion.title}
                        onClick={() => setInput(suggestion.text)}
                        className="group rounded-2xl border border-white/5 bg-white/5 p-4.5 text-left backdrop-blur-sm transition-all duration-300 hover:border-theme-primary/30 hover:bg-white/10 hover:shadow-lg hover:shadow-theme-primary/5 cursor-pointer"
                      >
                        <div className="flex items-start gap-3">
                          <div className="rounded-xl border border-white/10 bg-slate-950/40 p-2.5 transition-colors group-hover:bg-slate-900">
                            <suggestion.icon className="h-5 w-5 text-theme-accent" />
                          </div>
                          <div className="space-y-0.5 flex-1 min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 group-hover:text-slate-300">
                              {suggestion.title}
                            </p>
                            <p className="text-sm font-medium leading-relaxed text-slate-200 group-hover:text-white truncate">
                              {suggestion.text}
                            </p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((message, idx) => (
                <div
                  key={message.id}
                  className={`flex ${
                    message.role === 'user' ? 'justify-end' : 'justify-start'
                  } animate-slide-in-bottom`}
                  style={{
                    animationDelay: `${Math.min(idx * 40, 300)}ms`,
                  }}
                >
                  <div
                    className={`flex max-w-[92%] gap-3 sm:max-w-3xl ${
                      message.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                    }`}
                  >
                    {message.role === 'assistant' && (
                      <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-slate-950/60 shadow-md">
                        <Image src="/logo.jpg" alt="Nimbus" width={36} height={36} className="h-full w-full object-cover" />
                      </div>
                    )}
                    <div className="relative group/bubble flex flex-col gap-1.5">
                      <div
                        className={`rounded-2xl px-4.5 py-3.5 text-sm leading-relaxed shadow-md sm:text-[14.5px] ${
                          message.role === 'user'
                            ? 'rounded-tr-sm bg-gradient-to-r from-theme-primary to-theme-secondary text-white shadow-theme-glow/15 shadow-lg'
                            : 'rounded-tl-sm border border-white/10 bg-slate-950/50 text-slate-100 backdrop-blur-sm'
                        }`}
                      >
                        {message.role === 'user' ? (
                          <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
                        ) : (
                          <div className="space-y-4">
                            {parseMessageContent(message.content).map((part, pIdx) => {
                              if (part.type === 'code') {
                                return (
                                  <div
                                    key={pIdx}
                                    className="my-3 overflow-hidden rounded-xl border border-white/10 bg-slate-950 shadow-lg text-left"
                                  >
                                    <div className="flex items-center justify-between border-b border-white/5 bg-slate-900/50 px-4 py-2.5 text-xs font-mono text-slate-400">
                                      <span className="flex items-center gap-1.5 capitalize font-medium">
                                        <Code2 className="h-3.5 w-3.5 text-theme-accent" />
                                        {part.language || 'code'}
                                      </span>
                                      <CopyButton text={part.content} />
                                    </div>
                                    <pre className="overflow-x-auto p-4 font-mono text-xs sm:text-sm leading-relaxed text-slate-300 bg-slate-950/70">
                                      {highlightCode(part.content, part.language)}
                                    </pre>
                                  </div>
                                )
                              } else {
                                return (
                                  <div key={pIdx} className="text-left leading-relaxed">
                                    {renderTextWithMarkdown(part.content)}
                                  </div>
                                )
                              }
                            })}
                          </div>
                        )}
                      </div>

                      {/* Copy utility button for AI Assistant bubbles */}
                      {message.role === 'assistant' && (
                        <div className="self-end opacity-100 sm:opacity-0 group-hover/bubble:opacity-100 transition-opacity duration-200 mt-1">
                          <CopyButton text={message.content} />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}

            {isLoading && (
              <div className="flex justify-start gap-3 animate-slide-in-bottom">
                <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-slate-950/60 shadow-md">
                  <Image src="/logo.jpg" alt="Nimbus" width={36} height={36} className="h-full w-full object-cover animate-pulse" />
                </div>
                <div className="rounded-2xl rounded-tl-sm border border-white/10 bg-slate-950/50 px-4 py-3.5 text-sm text-slate-300 backdrop-blur-sm shadow-md flex items-center gap-3">
                  <div className="flex gap-1 items-center">
                    <span className="h-2 w-2 rounded-full bg-theme-accent animate-bounce-smooth" style={{ animationDelay: '0ms' }}></span>
                    <span className="h-2 w-2 rounded-full bg-theme-accent animate-bounce-smooth" style={{ animationDelay: '150ms' }}></span>
                    <span className="h-2 w-2 rounded-full bg-theme-accent animate-bounce-smooth" style={{ animationDelay: '300ms' }}></span>
                  </div>
                  <span className="text-[13px] font-medium text-slate-400">Nimbus is thinking...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <div className="sticky bottom-0 z-20 border-t border-white/10 bg-slate-950/70 px-4 py-4.5 backdrop-blur-xl sm:px-6">
          <form onSubmit={handleSubmit} className="mx-auto max-w-5xl">
            <div
              className={`flex items-end gap-2.5 rounded-[1.5rem] border p-2.5 shadow-[0_20px_50px_rgba(0,0,0,0.3)] backdrop-blur-sm transition-all duration-300 ${
                isFocused
                  ? 'border-theme-primary/40 bg-slate-950/60 shadow-theme-primary/10 shadow-[0_0_25px_var(--theme-glow)] ring-2 ring-theme-primary/10'
                  : 'border-white/10 bg-white/5'
              }`}
            >
              
              {/* Attachment Button Placeholder */}
              <button
                type="button"
                title="Attach files (mock)"
                className="flex-shrink-0 rounded-[1.1rem] border border-white/5 bg-white/5 p-3 text-slate-400 hover:border-white/10 hover:bg-white/10 hover:text-slate-200 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
              >
                <Paperclip className="h-4.5 w-4.5" />
              </button>

              <div className="flex-1 relative">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      handleSubmit(e as any)
                    }
                  }}
                  placeholder="Type a message... (Shift + Enter for new line)"
                  className="w-full resize-none rounded-xl border border-white/10 bg-slate-950/80 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-theme-primary/40 focus:outline-none focus:ring-2 focus:ring-theme-primary/10 sm:text-[14.5px] max-h-[140px] leading-relaxed scrollbar-hide"
                  rows={1}
                />
              </div>

              {/* Voice Input Indicator Placeholder */}
              <button
                type="button"
                title="Voice input (mock)"
                className="flex-shrink-0 rounded-[1.1rem] border border-white/5 bg-white/5 p-3 text-slate-400 hover:border-white/10 hover:bg-white/10 hover:text-slate-200 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
              >
                <Mic className="h-4.5 w-4.5" />
              </button>

              {/* Send Button */}
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                aria-label="Send message"
                className="flex-shrink-0 rounded-[1.1rem] bg-gradient-to-r from-theme-primary to-theme-secondary p-3.5 font-medium text-white shadow-[0_10px_20px_rgba(0,0,0,0.15)] shadow-theme-primary/20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-theme-primary/30 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none cursor-pointer"
              >
                <Send className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500 px-2 font-medium">
              <span className="hidden sm:inline">Press Enter to send • Shift + Enter for new line</span>
              <span className="sm:hidden">Enter to send</span>
              <span>© 2026 Nimbus AI • Crafted by Rohan Bin Ejaz</span>
            </div>
          </form>
        </div>
      </div>

      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-md md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
    </div>
  )
}
