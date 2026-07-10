import { generateText } from 'ai'
import { groq } from '@ai-sdk/groq'
import type { NextRequest } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const { messages } = await request.json()

    if (!messages || !Array.isArray(messages)) {
      return new Response(JSON.stringify({ error: 'Messages array is required' }), { 
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    if (!process.env.GROQ_API_KEY) {
      console.error('GROQ_API_KEY is not set')
      return new Response(JSON.stringify({ error: 'API key not configured' }), { 
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    console.log('Sending request to Groq with model: llama-3.1-8b-instant')
    
    const { text } = await generateText({
      model: groq('llama-3.1-8b-instant'),
      messages,
      system:
        'You are Nimbus, a helpful, friendly, and intelligent AI assistant. You provide accurate, insightful, and engaging responses. Keep your responses concise but informative. You are witty and approachable.',
      maxTokens: 1024,
    })

    console.log('Received response from Groq')

    // Return the response as a simple text stream
    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(text))
        controller.close()
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    })
  } catch (error) {
    console.error('Error in chat API:', error)
    const errorMessage = error instanceof Error ? error.message : 'Failed to generate response'
    console.error('Error details:', errorMessage)
    return new Response(JSON.stringify({ error: errorMessage }), { 
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}
