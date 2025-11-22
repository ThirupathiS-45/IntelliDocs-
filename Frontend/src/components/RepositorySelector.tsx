import { useState, useEffect } from 'react';
import { Github, Link, Search, Check, X, Loader } from 'lucide-react';

interface Repository {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string;
  owner: {
    login: string;
    avatar_url: string;
  };
}

interface RepositoryInfo {
  owner: string;
  name: string;
  full_name: string;
  url: string;
}

interface RepositorySelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onRepositorySelect: (repo: RepositoryInfo) => void;
  currentRepository?: RepositoryInfo | null;
}

export function RepositorySelector({ isOpen, onClose, onRepositorySelect, currentRepository }: RepositorySelectorProps) {
  const [activeTab, setActiveTab] = useState<'url' | 'github'>('url');
  const [repoUrl, setRepoUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [githubRepos, setGithubRepos] = useState<Repository[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [githubToken, setGithubToken] = useState('');

  // Load GitHub token from localStorage
  useEffect(() => {
    const token = localStorage.getItem('github_token');
    if (token) {
      setGithubToken(token);
    }
  }, []);

  const parseGitHubUrl = (url: string): RepositoryInfo | null => {
    try {
      // Handle different GitHub URL formats
      let repoPath = '';
      
      if (url.includes('github.com/')) {
        if (url.startsWith('https://github.com/')) {
          repoPath = url.replace('https://github.com/', '').replace('.git', '');
        } else if (url.startsWith('git@github.com:')) {
          repoPath = url.replace('git@github.com:', '').replace('.git', '');
        } else {
          // Extract from any URL containing github.com/
          const match = url.match(/github\.com\/([^\/]+\/[^\/]+)/);
          if (match) {
            repoPath = match[1];
          }
        }
        
        // Remove trailing slashes and extra paths
        repoPath = repoPath.split('/').slice(0, 2).join('/');
        
        const [owner, name] = repoPath.split('/');
        if (owner && name) {
          return {
            owner,
            name,
            full_name: repoPath,
            url: `https://github.com/${repoPath}`
          };
        }
      }
      return null;
    } catch {
      return null;
    }
  };

  const handleUrlSubmit = async () => {
    if (!repoUrl.trim()) {
      setError('Please enter a repository URL');
      return;
    }

    setIsLoading(true);
    setError('');

    const parsedRepo = parseGitHubUrl(repoUrl);
    if (!parsedRepo) {
      setError('Invalid GitHub repository URL. Please use format: https://github.com/owner/repo');
      setIsLoading(false);
      return;
    }

    try {
      // Verify the repository exists by calling GitHub API
      const response = await fetch(`https://api.github.com/repos/${parsedRepo.full_name}`, {
        headers: {
          'Accept': 'application/vnd.github.v3+json',
          'User-Agent': 'GitMCP-App/1.0'
        }
      });
      
      if (response.ok) {
        const repoData = await response.json();
        const repositoryInfo: RepositoryInfo = {
          owner: repoData.owner.login,
          name: repoData.name,
          full_name: repoData.full_name,
          url: repoData.html_url
        };
        
        // Save to backend and localStorage
        await saveRepositorySelection(repositoryInfo);
        onRepositorySelect(repositoryInfo);
        onClose();
      } else if (response.status === 404) {
        setError('Repository not found. Please check the URL and make sure the repository is public.');
      } else if (response.status === 403) {
        // Rate limited - allow user to proceed anyway
        const repositoryInfo: RepositoryInfo = {
          owner: parsedRepo.owner,
          name: parsedRepo.name,
          full_name: parsedRepo.full_name,
          url: parsedRepo.url
        };
        
        await saveRepositorySelection(repositoryInfo);
        onRepositorySelect(repositoryInfo);
        onClose();
        
        // Show a warning but don't block
        console.warn('GitHub API rate limit exceeded, proceeding with unverified repository');
      } else {
        const errorText = await response.text();
        console.error('GitHub API Error:', response.status, errorText);
        
        // For other errors, still allow proceeding but show warning
        const repositoryInfo: RepositoryInfo = {
          owner: parsedRepo.owner,
          name: parsedRepo.name,
          full_name: parsedRepo.full_name,
          url: parsedRepo.url
        };
        
        await saveRepositorySelection(repositoryInfo);
        onRepositorySelect(repositoryInfo);
        onClose();
        
        console.warn(`GitHub API returned ${response.status}, proceeding with unverified repository`);
      }
    } catch (err) {
      console.error('Repository verification error:', err);
      setError('Network error. Please check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchGitHubRepos = async () => {
    if (!githubToken) return;
    
    setIsLoading(true);
    try {
      const response = await fetch('https://api.github.com/user/repos?sort=updated&per_page=50', {
        headers: {
          'Authorization': `Bearer ${githubToken}`,
          'Accept': 'application/vnd.github.v3+json'
        }
      });
      
      if (response.ok) {
        const repos = await response.json();
        setGithubRepos(repos);
      } else {
        setError('Failed to fetch repositories. Please check your GitHub token.');
      }
    } catch {
      setError('Failed to connect to GitHub. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const saveGitHubToken = () => {
    localStorage.setItem('github_token', githubToken);
    fetchGitHubRepos();
  };

  const saveRepositorySelection = async (repo: RepositoryInfo) => {
    try {
      // Save to localStorage
      localStorage.setItem('selected_repository', JSON.stringify(repo));
      
      // Save to backend
      await fetch('http://localhost:8000/repository/set', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(repo),
      });
    } catch (error) {
      console.error('Failed to save repository selection:', error);
    }
  };

  const handleRepoSelect = async (repo: Repository) => {
    const repositoryInfo: RepositoryInfo = {
      owner: repo.owner.login,
      name: repo.name,
      full_name: repo.full_name,
      url: repo.html_url
    };
    
    await saveRepositorySelection(repositoryInfo);
    onRepositorySelect(repositoryInfo);
    onClose();
  };

  const filteredRepos = githubRepos.filter(repo =>
    repo.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    repo.full_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fadeIn">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[80vh] border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Select Repository</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-500 dark:text-gray-400" />
          </button>
        </div>

        {/* Current Repository Display */}
        {currentRepository && (
          <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3">
              <Github className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <div>
                <p className="text-sm text-blue-800 dark:text-blue-200 font-medium">Currently selected:</p>
                <p className="text-blue-600 dark:text-blue-400">{currentRepository.full_name}</p>
              </div>
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex border-b border-gray-200 dark:border-gray-700">
          <button
            onClick={() => setActiveTab('url')}
            className={`flex-1 px-6 py-3 text-sm font-medium transition-colors ${
              activeTab === 'url'
                ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400 bg-blue-50 dark:bg-blue-900/20'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
            }`}
          >
            <Link className="w-4 h-4 inline mr-2" />
            Repository URL
          </button>
          <button
            onClick={() => setActiveTab('github')}
            className={`flex-1 px-6 py-3 text-sm font-medium transition-colors ${
              activeTab === 'github'
                ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400 bg-blue-50 dark:bg-blue-900/20'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
            }`}
          >
            <Github className="w-4 h-4 inline mr-2" />
            My Repositories
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-96">
          {activeTab === 'url' ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  GitHub Repository URL
                </label>
                <input
                  type="text"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/username/repository"
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                  onKeyPress={(e) => e.key === 'Enter' && handleUrlSubmit()}
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Supports: https://github.com/owner/repo, git@github.com:owner/repo.git
                </p>
              </div>

              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <p className="text-red-700 dark:text-red-400 text-sm">{error}</p>
                </div>
              )}

              <button
                onClick={handleUrlSubmit}
                disabled={isLoading || !repoUrl.trim()}
                className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 dark:disabled:bg-gray-600 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    Select Repository
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {!githubToken ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      GitHub Personal Access Token
                    </label>
                    <input
                      type="password"
                      value={githubToken}
                      onChange={(e) => setGithubToken(e.target.value)}
                      placeholder="ghp_..."
                      className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                    />
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      Create a token at: <a href="https://github.com/settings/tokens" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">GitHub Settings</a>
                    </p>
                  </div>
                  <button
                    onClick={saveGitHubToken}
                    disabled={!githubToken.trim()}
                    className="w-full px-4 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 dark:disabled:bg-gray-600 text-white rounded-lg font-medium transition-colors"
                  >
                    Connect to GitHub
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <div className="flex-1 relative">
                      <Search className="w-4 h-4 absolute left-3 top-3.5 text-gray-400" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search repositories..."
                        className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                    <button
                      onClick={fetchGitHubRepos}
                      className="px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                    >
                      Refresh
                    </button>
                  </div>

                  {isLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader className="w-6 h-6 animate-spin text-blue-600" />
                      <span className="ml-2 text-gray-600 dark:text-gray-400">Loading repositories...</span>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {filteredRepos.map((repo) => (
                        <button
                          key={repo.id}
                          onClick={() => handleRepoSelect(repo)}
                          className="w-full p-3 text-left border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <img
                              src={repo.owner.avatar_url}
                              alt={repo.owner.login}
                              className="w-8 h-8 rounded-full"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-gray-900 dark:text-white truncate">
                                {repo.full_name}
                              </p>
                              {repo.description && (
                                <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                                  {repo.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </button>
                      ))}
                      
                      {filteredRepos.length === 0 && githubRepos.length > 0 && (
                        <p className="text-center text-gray-500 dark:text-gray-400 py-4">
                          No repositories match your search.
                        </p>
                      )}
                      
                      {githubRepos.length === 0 && !isLoading && (
                        <p className="text-center text-gray-500 dark:text-gray-400 py-4">
                          No repositories found. Click Refresh to load your repositories.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <p className="text-red-700 dark:text-red-400 text-sm">{error}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}