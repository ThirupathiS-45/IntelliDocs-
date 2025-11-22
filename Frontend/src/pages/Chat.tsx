import { useState, useEffect } from 'react';
import { Github, Send, ChevronDown, Menu, X, Copy, Check, Settings, ArrowLeft } from 'lucide-react';
import { ThemeToggle } from '../components/ThemeToggle';
import { ApiKeySettings } from '../components/ApiKeySettings';
import { RepositorySelector } from '../components/RepositorySelector';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const AI_MODELS = [
  'Qwen QWQ 32B',
  'Claude 3.5 Sonnet',
  'GPT-4',
  'Gemini Pro',
  'Llama 3.1 70B'
];

interface RepositoryInfo {
  owner: string;
  name: string;
  full_name: string;
  url: string;
}

interface MCPServer {
  name: string;
  url: string;
}

interface MCPConfigResponse {
  file_path?: string;
  config: any;
  instructions?: string[];
  server_name?: string;
  command?: string;
}

export function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [selectedModel, setSelectedModel] = useState(AI_MODELS[0]);
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  const [isMCPConfigModalOpen, setIsMCPConfigModalOpen] = useState(false);
  const [isRepositorySelectorOpen, setIsRepositorySelectorOpen] = useState(false);
  const [repositoryInfo, setRepositoryInfo] = useState<RepositoryInfo | null>(null);
  const [mcpServers, setMcpServers] = useState<MCPServer[]>([]);
  const [selectedMCPServer, setSelectedMCPServer] = useState<MCPServer | null>(null);
  const [mcpConfig, setMcpConfig] = useState<MCPConfigResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const projectName = repositoryInfo?.name || 'your-awesome-project';

  // Navigation function to go back to dashboard
  const goToDashboard = () => {
    history.pushState(null, '', '/');
    window.location.href = '/';
  };

  // Fetch repository information on component mount
  useEffect(() => {
    fetchRepositoryInfo();
  }, []);

  const fetchRepositoryInfo = async () => {
    try {
      // Check localStorage first
      const savedRepo = localStorage.getItem('selected_repository');
      if (savedRepo) {
        const repo = JSON.parse(savedRepo);
        setRepositoryInfo(repo);
        
        // Set up MCP server for this repository
        const newServer: MCPServer = {
          name: `${repo.name} Docs`,
          url: `https://gitmcp.io/${repo.full_name}`
        };
        setMcpServers([newServer]);
        setSelectedMCPServer(newServer);
      }
      
      const response = await fetch('http://localhost:8000/repository/info');
      if (response.ok) {
        const data = await response.json();
        setRepositoryInfo(data);
        
        // Set up MCP server for this repository
        const newServer: MCPServer = {
          name: `${data.name} Docs`,
          url: `https://gitmcp.io/${data.full_name}`
        };
        setMcpServers([newServer]);
        setSelectedMCPServer(newServer);
      }
    } catch (error) {
      console.error('Failed to fetch repository info:', error);
    }
  };

  const handleMCPServerSelect = async (server: MCPServer) => {
    setSelectedMCPServer(server);
    try {
      // Fetch cursor configuration as default
      const response = await fetch('http://localhost:8000/repository/mcp-config/cursor');
      if (response.ok) {
        const config = await response.json();
        setMcpConfig(config);
      }
    } catch (error) {
      console.error('Failed to fetch MCP config:', error);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRepositorySelect = async (repo: RepositoryInfo) => {
    setRepositoryInfo(repo);
    setIsRepositorySelectorOpen(false);
    
    // Update MCP servers with the new repository
    const newServer: MCPServer = {
      name: `${repo.name} Docs`,
      url: `https://gitmcp.io/${repo.full_name}`
    };
    setMcpServers([newServer]);
    setSelectedMCPServer(newServer);
    
    // Refetch MCP config for the new repository
    await handleMCPServerSelect(newServer);
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('http://localhost:8000/chat/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: input,
          model: selectedModel,
          repository: repositoryInfo
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const data = await response.json();
      
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.response,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please check if the backend server is running and your API key is configured.',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      {/* Mobile backdrop overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-20 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
      
      <aside
        className={`fixed md:static z-30 top-0 left-0 h-full transition-all duration-300 overflow-hidden flex flex-col bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700
        ${isSidebarOpen ? 'w-64' : 'w-0'} md:${isSidebarOpen ? 'w-64' : 'w-0'}`}
      >
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
              GM
            </div>
            <h2 className="font-bold text-gray-900 dark:text-white text-lg">IntelliDocs Chat</h2>
          </div>

          <nav className="space-y-2">
            <button
              onClick={() => setIsMCPConfigModalOpen(true)}
              className="w-full text-left px-3 py-2 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 font-medium flex items-center justify-between"
            >
              IntelliDocs Servers
              <span className="px-2 py-0.5 bg-blue-200 dark:bg-blue-800 text-blue-800 dark:text-blue-200 rounded-full text-xs">
                {mcpServers.length}
              </span>
            </button>
            <button
              onClick={() => setIsApiKeyModalOpen(true)}
              className="w-full text-left px-3 py-2 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              API Keys
            </button>
          </nav>
        </div>

        <div className="flex-1" />

        <div className="p-4 border-t border-gray-200 dark:border-gray-700 space-y-3">
          <a
            href=""
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-3 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <Github className="w-4 h-4" />
            <span className="text-sm">GitHub</span>
          </a>
          <div className="flex items-center justify-between px-3">
            <span className="text-xs text-gray-600 dark:text-gray-400">Theme</span>
            <ThemeToggle />
          </div>
          {/* <div className="px-3 text-xs text-gray-500 dark:text-gray-500">
            Built with Scira Chat
          </div> */}
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0">
        <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-2 sm:px-4 py-2 sm:py-3 flex items-center gap-2 sm:gap-3 sticky top-0 z-10">
          {/* Back button */}
          <button
            onClick={goToDashboard}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
            title="Back to Dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          
          {/* Menu buttons */}
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors md:hidden"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors hidden md:block"
          >
            {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          
          <div className="flex-1">
            <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
              Chat with {projectName} docs
            </h1>
          </div>
        </header>

        <div 
          className="flex-1 overflow-y-auto min-h-0"
          onClick={() => {
            // Close sidebar on mobile when clicking chat area
            if (window.innerWidth < 768 && isSidebarOpen) {
              setIsSidebarOpen(false);
            }
          }}
        >
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center px-4">
              <div className="text-center max-w-md">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <span className="text-white font-bold text-2xl">GM</span>
                </div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  Chat with {projectName} docs
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  Ask questions about {projectName} documentation and get instant answers
                </p>
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto px-2 sm:px-4 py-4 sm:py-6 space-y-4 sm:space-y-6">
              {messages.map(message => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[90vw] sm:max-w-[80%] rounded-2xl px-3 sm:px-4 py-2 sm:py-3 ${
                      message.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700'
                    } animate-fadeIn`}
                  >
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700 rounded-2xl px-4 py-3 animate-fadeIn">
                    <div className="flex gap-2">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-2 sm:p-4">
          <div className="max-w-3xl mx-auto">
            <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-end">
              <div className="flex-1 bg-gray-100 dark:bg-gray-900 rounded-xl border border-gray-300 dark:border-gray-600 overflow-hidden">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Send a message..."
                  rows={1}
                  className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-transparent text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none resize-none"
                  style={{ minHeight: '44px', maxHeight: '200px' }}
                />
              </div>

              <div className="relative flex-shrink-0">
                <button
                  onClick={() => setIsModelDropdownOpen(!isModelDropdownOpen)}
                  className="px-3 sm:px-4 py-2 sm:py-3 bg-gray-100 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors flex items-center gap-2 h-[44px] sm:h-[52px]"
                >
                  <span className="text-sm font-medium whitespace-nowrap">{selectedModel.split(' ')[0]}</span>
                  <ChevronDown className="w-4 h-4" />
                </button>

                {isModelDropdownOpen && (
                  <div className="absolute bottom-full mb-2 right-0 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl overflow-hidden min-w-[160px] sm:min-w-[200px] animate-fadeIn z-50">
                    {AI_MODELS.map(model => (
                      <button
                        key={model}
                        onClick={() => {
                          setSelectedModel(model);
                          setIsModelDropdownOpen(false);
                        }}
                        className={`w-full px-4 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
                          selectedModel === model
                            ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 font-medium'
                            : 'text-gray-900 dark:text-white'
                        }`}
                      >
                        {model}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                className="px-3 sm:px-4 py-2 sm:py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 dark:disabled:bg-gray-700 text-white rounded-xl transition-colors h-[44px] sm:h-[52px] disabled:cursor-not-allowed"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* MCP Server Configuration Modal */}
      {isMCPConfigModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <Settings className="w-6 h-6 text-blue-600" />
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">MCP Server Configuration</h2>
              </div>
              <button
                onClick={() => setIsMCPConfigModalOpen(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              <p className="text-sm text-blue-600 dark:text-blue-400 mb-4">
                {mcpServers.length} server currently active
              </p>

              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Available Servers</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Select multiple servers to combine their tools
              </p>

              <div className="space-y-3">
                {mcpServers.map((server, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-4 border border-blue-200 dark:border-blue-800 rounded-lg bg-blue-50 dark:bg-blue-900/20"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                        <Github className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900 dark:text-white">{server.name}</h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{server.url}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 text-xs rounded-full">
                        SSE
                      </span>
                      <button
                        onClick={() => handleMCPServerSelect(server)}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
                      >
                        Configure
                      </button>
                    </div>
                  </div>
                ))}

                {/* Add Server Button */}
                <button
                  onClick={() => setIsRepositorySelectorOpen(true)}
                  className="w-full p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-gray-600 dark:text-gray-400 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors duration-200 flex items-center justify-center gap-2"
                >
                  <Settings className="w-5 h-5" />
                  Add Server
                </button>
              </div>

              {/* Configuration Display */}
              {selectedMCPServer && mcpConfig && (
                <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                      Configuration for {selectedMCPServer.name}
                    </h4>
                    <button
                      onClick={() => copyToClipboard(JSON.stringify(mcpConfig.config, null, 2))}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors duration-200 flex items-center gap-2 text-sm font-medium"
                    >
                      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      {copied ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  
                  {mcpConfig.instructions && (
                    <div className="mb-3">
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Instructions:</p>
                      <ul className="list-disc list-inside text-sm text-gray-600 dark:text-gray-400 space-y-1">
                        {mcpConfig.instructions.map((instruction, index) => (
                          <li key={index}>{instruction}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  <div className="bg-gray-900 dark:bg-gray-950 rounded-lg p-4 overflow-x-auto">
                    <pre className="text-green-400 text-sm">
                      <code>{JSON.stringify(mcpConfig.config, null, 2)}</code>
                    </pre>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ApiKeySettings
        isOpen={isApiKeyModalOpen}
        onClose={() => setIsApiKeyModalOpen(false)}
      />
      
      <RepositorySelector
        isOpen={isRepositorySelectorOpen}
        onClose={() => setIsRepositorySelectorOpen(false)}
        onRepositorySelect={handleRepositorySelect}
        currentRepository={repositoryInfo}
      />
    </div>
  );
}