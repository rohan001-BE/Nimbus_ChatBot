# Nimbus Chat Bot - Setup Guide

Welcome to Nimbus Chat Bot, a professional AI-powered chatbot website built with Next.js, Tailwind CSS, and powered by Grok AI.

## Features

✨ **Professional Design**
- Clean, modern UI with glass-morphism effects
- Fully responsive (mobile, tablet, desktop)
- Dark and light mode support

🎨 **Smooth Animations**
- Fade-in and slide-in effects for messages
- Bounce loading indicator
- Smooth transitions and hover effects
- Animated gradient title

💬 **Real-time Chat**
- Streaming responses from Grok AI
- Real-time message display
- Auto-scrolling to latest message
- Typing indicators

📱 **Responsive Layout**
- Mobile sidebar with overlay
- Adaptive chat interface
- Touch-friendly controls
- Optimized for all screen sizes

## Setup Instructions

### 1. Install AI SDK and Grok Provider

```bash
npm install ai @ai-sdk/xai
```

### 2. Set Up Environment Variables

In your Vercel project, add the following environment variable in the **Settings → Environment Variables** section:

**Variable Name:** `XAI_API_KEY`
**Value:** Your xAI API key (get it from https://console.x.ai/)

### 3. Deploy to Vercel

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Vercel will automatically detect the environment variables
4. Deploy!

Or click the button below to deploy directly:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

## How to Use

1. **Start a Conversation**: Type your message in the input field at the bottom
2. **Send Message**: Click the send button or press Enter (Shift+Enter for new line)
3. **New Chat**: Click "New Chat" to start a fresh conversation
4. **Mobile**: Use the menu icon to open/close the sidebar

## API Integration

The chatbot uses the Grok API via the `@ai-sdk/xai` provider. The streaming endpoint at `/api/chat` handles all conversation logic.

### Key Features:
- Stream responses for real-time display
- Support for multi-turn conversations
- System prompt customization
- Error handling with user-friendly messages

## Customization

### Change the Model
Edit `/app/api/chat/route.ts` and modify:
```typescript
model: xai('grok-4', { apiKey: process.env.XAI_API_KEY })
```

Available models:
- `grok-4` (recommended for better quality)
- `grok-2` (faster responses)
- `grok-2-vision-1212` (with vision capabilities)

### Customize System Prompt
Edit the `system` field in `/app/api/chat/route.ts`:
```typescript
system: 'Your custom system prompt here...'
```

### Modify Colors
Edit `/app/globals.css` and update the color variables under `:root` and `.dark` classes.

### Adjust Animations
Edit `/lib/animations.css` to customize animation speeds and effects.

## File Structure

```
├── app/
│   ├── api/
│   │   └── chat/
│   │       └── route.ts           # Grok API integration
│   ├── globals.css                # Tailwind config & theme
│   ├── layout.tsx                 # Root layout
│   └── page.tsx                   # Main chatbot page
├── lib/
│   ├── animations.css             # Custom animations
│   └── utils.ts                   # Utility functions
└── SETUP.md                       # This file
```

## Troubleshooting

### "XAI_API_KEY is not set"
- Ensure you've added the environment variable in Vercel
- Rebuild and redeploy your application
- Check the Environment Variables section in Vercel project settings

### Messages not sending
- Check browser console for errors (F12)
- Verify your XAI_API_KEY is valid
- Ensure the API route is working (check `/api/chat`)

### Styling issues
- Clear your browser cache (Ctrl+Shift+Delete or Cmd+Shift+Delete)
- Hard refresh the page (Ctrl+F5 or Cmd+Shift+R)
- Check that Tailwind CSS is properly compiled

### Mobile layout broken
- The sidebar uses `md:` breakpoint
- Adjust breakpoints in `/app/page.tsx` if needed
- Test in browser DevTools mobile mode

## Performance Tips

1. **Messages Storage**: Currently stores in memory. For persistence, integrate with a database
2. **Message Limit**: Consider implementing message history limits
3. **Caching**: Add caching for frequently asked questions
4. **Compression**: Enable gzip compression in Next.js

## Security Best Practices

1. ✅ API key stored securely as environment variable
2. ✅ Never expose API keys in client-side code
3. ✅ Use HTTPS in production
4. ✅ Rate limit API requests if needed
5. Add CORS headers if needed for cross-origin requests

## Future Enhancements

- 💾 Save chat history to database
- 👤 User authentication
- 🗂️ Multiple conversation threads
- 🎨 Theme customization UI
- 📱 Mobile app version
- 🔊 Voice input/output
- 📊 Analytics dashboard

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review Grok AI documentation: https://docs.x.ai/
3. Check xAI API docs: https://console.x.ai/
4. Visit Next.js docs: https://nextjs.org/

## License

This project is open source and available for personal and commercial use.

---

**Built with ❤️ using Next.js, Tailwind CSS, and Grok AI**
