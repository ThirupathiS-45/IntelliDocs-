# GitMCP - AI-Powered Documentation Chat System

A full-stack application that provides an AI-powered chat interface for documentation. Built with React (Frontend) and FastAPI (Backend), featuring Google Gemini integration and Model Context Protocol (MCP) support.

## 🚀 Features

- 💬 Real-time AI chat interface
- 🤖 Multiple AI model support (GPT-3.5, GPT-4, etc.)
- 📚 Documentation search via MCP integration
- 🔐 Secure API key management
- 🌙 Dark/Light theme toggle
- 📱 Responsive design
- 🎨 Modern UI with Tailwind CSS

## 🏗️ Architecture

```
GitMCP/
├── Frontend/          # React + TypeScript + Vite
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── contexts/      # React contexts (Theme)
│   │   ├── pages/         # Main pages (Chat, Dashboard)
│   │   └── ...
│   └── ...
└── Backend/           # FastAPI + Python
    ├── app/
    │   ├── models/        # Pydantic schemas & settings
    │   ├── routes/        # API endpoints
    │   ├── services/      # Business logic
    │   └── main.py        # FastAPI app
    └── ...
```

## 🛠️ Setup Instructions

### Prerequisites

- **Node.js** (v18+ recommended)
- **Python** (3.8+ recommended)
- **Google Gemini API Key** (for AI functionality)

### Backend Setup

1. **Navigate to Backend directory:**
   ```bash
   cd Backend
   ```

2. **Create virtual environment:**
   ```bash
   python -m venv venv
   
   # Windows
   venv\Scripts\activate
   
   # macOS/Linux
   source venv/bin/activate
   ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure environment:**
   ```bash
   # Edit .env file and add your API keys:
   GEMINI_API_KEY=your_gemini_api_key_here
   GITHUB_TOKEN=your_github_token_here  # Optional but recommended
   ```

   **Optional: Setting up GitHub Token**
   
   To enable full GitHub repository analysis features and avoid API rate limiting, add a GitHub Personal Access Token:
   
   1. Go to https://github.com/settings/tokens
   2. Click "Generate new token" → "Generate new token (classic)"
   3. Select scopes: `public_repo`, `read:user`
   4. Copy the token and add it to your `.env` file as `GITHUB_TOKEN=your_token_here`
   
   Without a GitHub token, the app will still work but with limited GitHub API functionality (no code search, limited file fetching).

5. **Start the backend server:**
   ```bash
   python run.py
   ```
   
   The backend will be available at: http://localhost:8000

### Frontend Setup

1. **Navigate to Frontend directory:**
   ```bash
   cd Frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```
   
   The frontend will be available at: http://localhost:5173

## 🎯 Usage

1. **Start both servers** (Backend on :8000, Frontend on :5173)

2. **Set up API Key:**
   - Click "API Keys" in the sidebar
   - Enter your OpenAI API key
   - Click "Save Keys"

3. **Start Chatting:**
   - Navigate to the Chat page
   - Type your message
   - Select your preferred AI model
   - Get AI-powered responses!

## 🔧 API Documentation

Once the backend is running, you can access:
- **Interactive API Docs**: http://localhost:8000/docs
- **ReDoc Documentation**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/health

### Key Endpoints

- `POST /chat/send` - Send messages to AI
- `GET /chat/history` - Retrieve chat history
- `POST /auth/set-key` - Configure API keys
- `POST /docs/search` - Search documentation

## 🎨 Frontend Features

- **Modern React Architecture** with TypeScript
- **Tailwind CSS** for styling
- **Theme Context** for dark/light mode
- **Responsive Design** for all devices
- **Real-time Chat Interface**
- **API Key Management Modal**

## 🔒 Security

- API keys are stored securely in localStorage (frontend) and environment variables (backend)
- CORS properly configured for cross-origin requests
- Input validation and error handling throughout

## 🚧 Development

### Frontend Development
```bash
cd Frontend
npm run dev          # Start dev server
npm run build        # Build for production
npm run preview      # Preview production build
```

### Backend Development
```bash
cd Backend
python run.py        # Start with auto-reload
uvicorn app.main:app --reload  # Alternative start method
```

## 📦 Dependencies

### Frontend
- React 18
- TypeScript
- Vite
- Tailwind CSS
- Lucide React (icons)

### Backend
- FastAPI
- Uvicorn
- Pydantic
- OpenAI Python SDK
- Python-dotenv

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Troubleshooting

### Common Issues

1. **"Failed to send message"**
   - Ensure backend server is running on port 8000
   - Check if OpenAI API key is properly configured

2. **CORS errors**
   - Verify frontend origin is allowed in backend CORS settings
   - Check if both servers are running on correct ports

3. **"openai package not installed"**
   - Ensure all backend dependencies are installed: `pip install -r requirements.txt`

4. **Chat not working**
   - Check browser console for errors
   - Verify API key is set in the API Keys modal

### Getting Help

- Check the browser console for frontend errors
- Check the backend logs for API errors
- Ensure all dependencies are properly installed
- Verify environment variables are set correctly

---

**Built with ❤️ using React, FastAPI, and OpenAI**