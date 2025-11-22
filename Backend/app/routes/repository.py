# app/routes/repository.py
from fastapi import APIRouter
from app.models.schemas import RepositoryInfo, MCPConfig
import os
import subprocess

router = APIRouter()

def get_git_repo_info():
    """Get repository information from git remote"""
    try:
        # Get remote URL
        result = subprocess.run(['git', 'remote', 'get-url', 'origin'], 
                              capture_output=True, text=True, cwd='.')
        if result.returncode == 0:
            remote_url = result.stdout.strip()
            # Parse GitHub URL
            if 'github.com' in remote_url:
                # Extract owner/repo from URL
                if remote_url.startswith('https://github.com/'):
                    repo_path = remote_url.replace('https://github.com/', '').replace('.git', '')
                elif remote_url.startswith('git@github.com:'):
                    repo_path = remote_url.replace('git@github.com:', '').replace('.git', '')
                else:
                    repo_path = "your-awesome-project"
                
                parts = repo_path.split('/')
                if len(parts) >= 2:
                    return {
                        "owner": parts[0],
                        "name": parts[1],
                        "full_name": repo_path,
                        "url": f"https://github.com/{repo_path}"
                    }
    except Exception:
        pass
    
    # Default fallback
    return {
        "owner": "your-username",
        "name": "githubmcp",
        "full_name": "your-username/githubmcp", 
        "url": "https://github.com/your-username/githubmcp"
    }

# In-memory storage for selected repository (in production, use database)
selected_repository = None

@router.get("/info", response_model=RepositoryInfo)
async def get_repository_info():
    """Get current repository information"""
    global selected_repository
    
    # Return selected repository if available
    if selected_repository:
        return RepositoryInfo(**selected_repository)
    
    # Fallback to local git repository
    repo_info = get_git_repo_info()
    return RepositoryInfo(**repo_info)

@router.post("/set")
async def set_repository(repo: RepositoryInfo):
    """Set the selected repository"""
    global selected_repository
    selected_repository = {
        "owner": repo.owner,
        "name": repo.name,
        "full_name": repo.full_name,
        "url": repo.url
    }
    return {"status": "Repository set successfully", "repository": selected_repository}

@router.get("/mcp-config/{tool}")
async def get_mcp_config(tool: str):
    """Get MCP configuration for specific AI tool"""
    global selected_repository
    
    # Use selected repository if available, otherwise fall back to local git repo
    if selected_repository:
        repo_info = selected_repository
    else:
        repo_info = get_git_repo_info()
    
    # Check if repo_info is valid
    if not repo_info or not repo_info.get('full_name'):
        return {"error": "Repository information not available"}
    
    # Base MCP server URL using the actual selected repository
    server_url = f"https://gitmcp.io/{repo_info['full_name']}"
    
    # Use repository name as the server name
    server_name = f"{repo_info['name']} Docs"
    
    configs = {
        "cursor": {
            "file_path": "~/.cursor/mcp.json",
            "config": {
                "mcpServers": {
                    server_name: {
                        "url": server_url
                    }
                }
            }
        },
        "claude": {
            "file_path": "claude_desktop_config.json",
            "config": {
                "mcpServers": {
                    server_name: {
                        "command": "npx",
                        "args": [
                            "mcp-remote",
                            server_url
                        ]
                    }
                }
            }
        },
        "windsurf": {
            "file_path": "~/.codeium/windsurf/mcp_config.json",
            "config": {
                "mcpServers": {
                    server_name: {
                        "serverUrl": server_url
                    }
                }
            }
        },
        "vscode": {
            "file_path": ".vscode/mcp.json",
            "config": {
                "servers": {
                    server_name: {
                        "type": "sse",
                        "url": server_url
                    }
                }
            }
        },
        "cline": {
            "file_path": "~/Library/Application Support/Code/User/globalStorage/saoudrizwan.claude-dev/settings/cline_mcp_settings.json",
            "config": {
                "mcpServers": {
                    server_name: {
                        "url": server_url,
                        "disabled": False,
                        "autoApprove": []
                    }
                }
            }
        },
        "augment-code": {
            "instructions": [
                "Open Augment Code settings",
                "Navigate to the MCP section", 
                "Add a new MCP server with the following details"
            ],
            "server_name": server_name,
            "command": f"npx mcp-remote {server_url}",
            "config": {
                "mcpServers": {
                    server_name: {
                        "command": "npx",
                        "args": [
                            "mcp-remote",
                            server_url
                        ]
                    }
                }
            }
        },
        "msty-ai": {
            "config": {
                "mcpServers": {
                    server_name: {
                        "command": "npx",
                        "args": [
                            "mcp-remote", 
                            server_url
                        ]
                    }
                }
            },
            "instructions": [
                "Copy the following JSON configuration:",
                "Go to Msty Studio > Tools > 'Import Tools from JSON Clipboard'"
            ]
        }
    }
    
    return configs.get(tool.lower(), {"error": "Tool not supported"})