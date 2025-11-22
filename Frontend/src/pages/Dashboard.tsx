import { useState, useEffect } from 'react';
import { Github, Copy, Check, ChevronDown, ChevronUp, ExternalLink, Sparkles, Settings } from 'lucide-react';
import { ThemeToggle } from '../components/ThemeToggle';
import { ApiKeySettings } from '../components/ApiKeySettings';
import { RepositorySelector } from '../components/RepositorySelector';

const AI_TOOLS = [
  {
    name: 'Cursor',
    website: 'https://cursor.sh',
    icon: '⚡', // Using emoji icons for now, can be replaced with actual SVGs
    description: 'AI-powered code editor'
  },
  {
    name: 'Claude',
    website: 'https://claude.ai',
    icon: '🔮',
    description: 'Anthropic\'s AI assistant'
  },
  {
    name: 'Msty AI',
    website: 'https://msty.app',
    icon: '🤖',
    description: 'Multi-model AI interface'
  },
  {
    name: 'Windsurf',
    website: 'https://codeium.com/windsurf',
    icon: '🏄‍♂️',
    description: 'AI-powered coding assistant'
  },
  {
    name: 'Augment Code',
    website: 'https://augmentcode.com',
    icon: '🚀',
    description: 'Code augmentation platform'
  },
  {
    name: 'VSCode',
    website: 'https://code.visualstudio.com',
    icon: '💻',
    description: 'Visual Studio Code editor'
  },
  {
    name: 'Cline',
    website: 'https://github.com/clinebot/cline',
    icon: '🔧',
    description: 'AI coding assistant'
  }
];



interface RepositoryInfo {
  owner: string;
  name: string;
  full_name: string;
  url: string;
}

interface MCPConfigResponse {
  file_path?: string;
  config: any;
  instructions?: string[];
  server_name?: string;
  command?: string;
}

export function Dashboard() {
  const [copied, setCopied] = useState(false);
  const [configCopied, setConfigCopied] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  const [isRepositorySelectorOpen, setIsRepositorySelectorOpen] = useState(false);
  const [repositoryInfo, setRepositoryInfo] = useState<RepositoryInfo | null>(null);
  const [selectedTool, setSelectedTool] = useState<string | null>(null);
  const [mcpConfig, setMcpConfig] = useState<MCPConfigResponse | null>(null);

  const serverUrl = repositoryInfo ? `https://gitmcp.io/${repositoryInfo.full_name}` : 'https://gitmcp-docs.your-project.com';
  const projectName = repositoryInfo?.name || 'your-awesome-project';

  // Fetch repository information on component mount
  useEffect(() => {
    fetchRepositoryInfo();
  }, []);

  const fetchRepositoryInfo = async () => {
    try {
      // Check localStorage first
      const savedRepo = localStorage.getItem('selected_repository');
      if (savedRepo) {
        setRepositoryInfo(JSON.parse(savedRepo));
      }
      
      // Also fetch from backend
      const response = await fetch('http://localhost:8000/repository/info');
      if (response.ok) {
        const data = await response.json();
        setRepositoryInfo(data);
      }
    } catch (error) {
      console.error('Failed to fetch repository info:', error);
    }
  };

  const handleRepositorySelect = (repo: RepositoryInfo) => {
    setRepositoryInfo(repo);
    // Clear any existing MCP config when repository changes
    setSelectedTool(null);
    setMcpConfig(null);
    // Force a re-fetch of repository info to ensure backend is updated
    setTimeout(() => {
      fetchRepositoryInfo();
    }, 500);
  };

  const handleToolClick = async (tool: string) => {
    try {
      const response = await fetch(`http://localhost:8000/repository/mcp-config/${tool.toLowerCase().replace(' ', '-')}`);
      if (response.ok) {
        const config = await response.json();
        setSelectedTool(tool);
        setMcpConfig(config);
      }
    } catch (error) {
      console.error('Failed to fetch MCP config:', error);
    }
  };

  const copyToClipboard = (text: string, setFunction: (val: boolean) => void) => {
    navigator.clipboard.writeText(text);
    setFunction(true);
    setTimeout(() => setFunction(false), 2000);
  };



  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 transition-colors duration-300">
      <div className="max-w-4xl mx-auto px-2 sm:px-4 md:px-6 lg:px-8 py-4 sm:py-8">
        <header className="mb-8 sm:mb-12 text-center">
          <div className="mb-6">
            <div className="flex items-center justify-center gap-3 mb-4">
              <h1 className="text-3xl sm:text-5xl font-bold text-gray-900 dark:text-white">
                IntelliDocs
              </h1>
              <a
                href={repositoryInfo?.url || `https://github.com/${projectName}`}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
              >
                <Github className="w-6 h-6 text-gray-700 dark:text-gray-300" />
              </a>
            </div>
            <p className="text-gray-600 dark:text-gray-400 text-lg sm:text-xl mb-6">
              for the <span className="font-mono text-blue-600 dark:text-blue-400">{projectName}</span> GitHub repository
            </p>
            <a
              href="/chat"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-medium hover:from-blue-700 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl text-lg"
            >
              <Sparkles className="w-5 h-5" />
              New! Chat with Docs online
            </a>
          </div>
          <div className="flex items-center justify-center gap-3 mt-6">
            <button
              onClick={() => setIsRepositorySelectorOpen(true)}
              className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center gap-2 font-medium text-gray-700 dark:text-gray-300"
            >
              <Github className="w-4 h-4" />
              Select Repository
            </button>
            <ThemeToggle />
          </div>
        </header>

        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700 transition-colors duration-300">
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
              MCP Server URL
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={serverUrl}
                readOnly
                className="flex-1 px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={() => copyToClipboard(serverUrl, setCopied)}
                className="px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors duration-200 flex items-center gap-2 font-medium"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700 transition-colors duration-300">
            <div className="mb-4">
              <input
                type="text"
                placeholder="Search documentation..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700 transition-colors duration-300">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Connect your AI assistant
            </h2>

            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                  Select your tools:
                </p>
                <button
                  onClick={() => setIsApiKeyModalOpen(true)}
                  className="px-3 py-1.5 text-sm bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg font-medium transition-all duration-200"
                >
                  API Keys
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {AI_TOOLS.map(tool => (
                  <button
                    key={tool.name}
                    onClick={() => handleToolClick(tool.name)}
                    className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center gap-2 justify-center ${
                      selectedTool === tool.name
                        ? 'bg-blue-600 text-white shadow-md'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                    }`}
                    title={tool.description}
                  >
                    <span className="text-lg">{tool.icon}</span>
                    <span>{tool.name}</span>
                  </button>
                ))}
              </div>
              
              {/* Display MCP Configuration when a tool is selected */}
              {selectedTool && mcpConfig && (
                <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                      Configuration for {selectedTool}
                    </h4>
                    <button
                      onClick={() => copyToClipboard(JSON.stringify(mcpConfig.config, null, 2), setConfigCopied)}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors duration-200 flex items-center gap-2 text-sm font-medium"
                    >
                      {configCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      {configCopied ? 'Copied!' : 'Copy'}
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
                  
                  {mcpConfig.file_path && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      <strong>File path:</strong> <code className="bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded text-xs">{mcpConfig.file_path}</code>
                    </p>
                  )}
                  
                  {mcpConfig.server_name && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      <strong>Server name:</strong> {mcpConfig.server_name}
                    </p>
                  )}
                  
                  {mcpConfig.command && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                      <strong>Command:</strong> <code className="bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded text-xs">{mcpConfig.command}</code>
                    </p>
                  )}
                  
                  <div className="bg-gray-900 dark:bg-gray-950 rounded-lg p-4 overflow-x-auto">
                    <pre className="text-green-400 text-sm">
                      <code>{JSON.stringify(mcpConfig.config, null, 2)}</code>
                    </pre>
                  </div>
                </div>
              )}
            </div>



            {/* <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
              <button
                onClick={() => setShowInstructions(!showInstructions)}
                className="w-full flex items-center justify-between text-left font-medium text-blue-900 dark:text-blue-300"
              >
                <span>Setup Instructions</span>
                {showInstructions ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
              </button>

              {showInstructions && (
                <div className="mt-4 space-y-3 text-sm text-blue-800 dark:text-blue-200 animate-fadeIn">
                  <p className="font-medium">For Msty Studio:</p>
                  <ol className="list-decimal list-inside space-y-2 pl-2">
                    <li>Go to Msty Studio → Tools</li>
                    <li>Click "Import Tools from JSON Clipboard"</li>
                    <li>Paste the configuration above</li>
                    <li>Save and restart your assistant</li>
                  </ol>
                  <a
                    href="https://docs.gitmcp.com/setup"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline font-medium"
                  >
                    View full documentation
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div> */}
          </div>
        </div>

        {/* AI Tools Navigation Section */}
        <div className="mt-8 bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700 transition-colors duration-300">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Quick Access to AI Tools
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Click on any tool below to visit their official website
          </p>
          
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
            {AI_TOOLS.map(tool => (
              <a
                key={`nav-${tool.name}`}
                href={tool.website}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center gap-2 p-4 rounded-lg bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 transition-all duration-200 hover:shadow-md group"
                title={`Visit ${tool.name} - ${tool.description}`}
              >
                <div className="text-2xl group-hover:scale-110 transition-transform duration-200">
                  {tool.icon}
                </div>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300 text-center">
                  {tool.name}
                </span>
                <ExternalLink className="w-3 h-3 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
              </a>
            ))}
          </div>
        </div>

        <footer className="mt-12 text-center text-sm text-gray-600 dark:text-gray-400 space-y-2">
          <div className="flex items-center justify-center gap-4">
            <a
              href="https://github.com/gitmcp"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-gray-900 dark:hover:text-gray-200 transition-colors"
            >
              <Github className="w-5 h-5 inline" />
            </a>
            <span>•</span>
            <a
              href="/license"
              className="hover:text-gray-900 dark:hover:text-gray-200 transition-colors"
            >
              MIT License
            </a>
          </div>
          <p>Built with ♥ by GitMCP</p>
        </footer>
      </div>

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
