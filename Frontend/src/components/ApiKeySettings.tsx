import { useState, useEffect } from 'react';
import { X } from 'lucide-react';

interface ApiKeySettingsProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ApiKeys {
  gemini: string;
  openai: string;
  anthropic: string;
  groq: string;
  xai: string;
}

export function ApiKeySettings({ isOpen, onClose }: ApiKeySettingsProps) {
  const [keys, setKeys] = useState<ApiKeys>({
    gemini: '',
    openai: '',
    anthropic: '',
    groq: '',
    xai: ''
  });

  useEffect(() => {
    if (isOpen) {
      const stored = localStorage.getItem('apiKeys');
      if (stored) {
        try {
          setKeys(JSON.parse(stored));
        } catch (e) {
          console.error('Failed to parse stored API keys');
        }
      }
    }
  }, [isOpen]);

  const handleSave = async () => {
    // Save to localStorage
    localStorage.setItem('apiKeys', JSON.stringify(keys));
    
    // Send Gemini key to backend if provided
    if (keys.gemini) {
      try {
        const response = await fetch('http://localhost:8000/auth/set-key', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            key: keys.gemini
          }),
        });
        
        if (!response.ok) {
          console.error('Failed to set API key on backend');
        }
      } catch (error) {
        console.error('Error setting API key:', error);
      }
    }
    
    onClose();
  };

  const handleClear = () => {
    const emptyKeys = {
      gemini: '',
      openai: '',
      anthropic: '',
      groq: '',
      xai: ''
    };
    setKeys(emptyKeys);
    localStorage.setItem('apiKeys', JSON.stringify(emptyKeys));
  };

  const handleCancel = () => {
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fadeIn">
      <div className="bg-gray-900 rounded-2xl shadow-2xl max-w-lg w-full border border-gray-700 animate-fadeIn">
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <h2 className="text-2xl font-bold text-white">API Key Settings</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        <div className="p-6">
          <p className="text-gray-400 text-sm mb-6">
            Enter your own API keys for different AI providers. Keys are stored securely in your browser's local storage.
          </p>

          <div className="space-y-5">
            <div>
              <label className="block text-white font-medium mb-2">
                Google Gemini API Key
              </label>
              <input
                type="password"
                value={keys.gemini}
                onChange={(e) => setKeys({ ...keys, gemini: e.target.value })}
                placeholder="AIza..."
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-white font-medium mb-2">
                Anthropic API Key
              </label>
              <input
                type="password"
                value={keys.anthropic}
                onChange={(e) => setKeys({ ...keys, anthropic: e.target.value })}
                placeholder="sk-ant-..."
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-white font-medium mb-2">
                Groq API Key
              </label>
              <input
                type="password"
                value={keys.groq}
                onChange={(e) => setKeys({ ...keys, groq: e.target.value })}
                placeholder="gsk_..."
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-white font-medium mb-2">
                XAI API Key
              </label>
              <input
                type="password"
                value={keys.xai}
                onChange={(e) => setKeys({ ...keys, xai: e.target.value })}
                placeholder="xai-..."
                className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between p-6 border-t border-gray-700">
          <button
            onClick={handleClear}
            className="px-5 py-2.5 bg-red-900/50 hover:bg-red-900/70 text-red-200 rounded-lg font-medium transition-colors"
          >
            Clear All Keys
          </button>
          <div className="flex gap-3">
            <button
              onClick={handleCancel}
              className="px-5 py-2.5 bg-gray-800 hover:bg-gray-700 text-white rounded-lg font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg font-medium transition-colors"
            >
              Save Keys
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
