import requests
import base64
from typing import Dict, List, Optional, Any
import logging
import os

logger = logging.getLogger(__name__)

class GitHubService:
    def __init__(self, token: Optional[str] = None):
        self.token = token or os.getenv('GITHUB_TOKEN')
        self.base_url = "https://api.github.com"
        self.session = requests.Session()
        if self.token:
            self.session.headers.update({'Authorization': f'token {self.token}'})
        self.session.headers.update({
            'Accept': 'application/vnd.github.v3+json',
            'User-Agent': 'GitMCP-Chatbot/1.0'
        })

    def get_repository_info(self, owner: str, repo: str) -> Optional[Dict[str, Any]]:
        """Get basic repository information"""
        try:
            url = f"{self.base_url}/repos/{owner}/{repo}"
            response = self.session.get(url)
            response.raise_for_status()
            return response.json()
        except Exception as e:
            logger.error(f"Error fetching repository info: {e}")
            return None

    def get_repository_contents(self, owner: str, repo: str, path: str = "") -> Optional[List[Dict[str, Any]]]:
        """Get repository contents at a specific path"""
        try:
            url = f"{self.base_url}/repos/{owner}/{repo}/contents/{path}"
            response = self.session.get(url)
            response.raise_for_status()
            return response.json()
        except Exception as e:
            logger.error(f"Error fetching repository contents: {e}")
            return None

    def get_file_content(self, owner: str, repo: str, path: str) -> Optional[str]:
        """Get the content of a specific file"""
        try:
            url = f"{self.base_url}/repos/{owner}/{repo}/contents/{path}"
            response = self.session.get(url)
            response.raise_for_status()
            data = response.json()
            
            if data.get('type') == 'file' and data.get('content'):
                # Decode base64 content
                content = base64.b64decode(data['content']).decode('utf-8')
                return content
            return None
        except Exception as e:
            # Only log 404 errors as debug level since files may not exist
            if '404' in str(e):
                logger.debug(f"File not found: {path}")
            else:
                logger.debug(f"Error fetching file content: {e}")
            return None

    def get_readme(self, owner: str, repo: str) -> Optional[str]:
        """Get repository README content"""
        try:
            url = f"{self.base_url}/repos/{owner}/{repo}/readme"
            response = self.session.get(url)
            response.raise_for_status()
            data = response.json()
            
            if data.get('content'):
                content = base64.b64decode(data['content']).decode('utf-8')
                return content
            return None
        except Exception as e:
            logger.error(f"Error fetching README: {e}")
            return None

    def get_package_json(self, owner: str, repo: str) -> Optional[Dict[str, Any]]:
        """Get package.json content for Node.js projects"""
        content = self.get_file_content(owner, repo, 'package.json')
        if content:
            try:
                import json
                return json.loads(content)
            except json.JSONDecodeError:
                return None
        return None

    def get_requirements_txt(self, owner: str, repo: str) -> Optional[List[str]]:
        """Get requirements.txt content for Python projects"""
        content = self.get_file_content(owner, repo, 'requirements.txt')
        if content:
            return [line.strip() for line in content.split('\n') if line.strip() and not line.startswith('#')]
        return None

    def get_repository_structure(self, owner: str, repo: str, max_depth: int = 3) -> Dict[str, Any]:
        """Get repository file structure"""
        def get_tree_recursive(path: str = "", depth: int = 0) -> Dict[str, Any]:
            if depth >= max_depth:
                return {}
            
            contents = self.get_repository_contents(owner, repo, path)
            if not contents:
                return {}
            
            structure = {}
            for item in contents:
                if item['type'] == 'dir':
                    structure[item['name']] = {
                        'type': 'directory',
                        'contents': get_tree_recursive(item['path'], depth + 1)
                    }
                else:
                    structure[item['name']] = {
                        'type': 'file',
                        'size': item.get('size', 0),
                        'path': item['path']
                    }
            return structure
        
        return get_tree_recursive()

    def get_recent_commits(self, owner: str, repo: str, limit: int = 10) -> Optional[List[Dict[str, Any]]]:
        """Get recent commits"""
        try:
            url = f"{self.base_url}/repos/{owner}/{repo}/commits"
            response = self.session.get(url, params={'per_page': limit})
            response.raise_for_status()
            return response.json()
        except Exception as e:
            logger.error(f"Error fetching commits: {e}")
            return None

    def get_issues(self, owner: str, repo: str, state: str = 'open', limit: int = 10) -> Optional[List[Dict[str, Any]]]:
        """Get repository issues"""
        try:
            url = f"{self.base_url}/repos/{owner}/{repo}/issues"
            response = self.session.get(url, params={'state': state, 'per_page': limit})
            response.raise_for_status()
            return response.json()
        except Exception as e:
            logger.error(f"Error fetching issues: {e}")
            return None

    def analyze_repository(self, owner: str, repo: str) -> Dict[str, Any]:
        """Comprehensive repository analysis with rate limit handling"""
        analysis = {
            'basic_info': None,
            'readme': '',
            'structure': {},
            'recent_commits': [],
            'open_issues': [],
            'dependencies': {},
            'tech_stack': []
        }
        
        # Try to get basic info first - most important
        try:
            analysis['basic_info'] = self.get_repository_info(owner, repo)
        except Exception as e:
            logger.error(f"Failed to get basic repo info: {e}")
        
        # Only proceed if we got basic info
        if not analysis['basic_info']:
            return analysis
        
        # Try to get README - important for context
        try:
            analysis['readme'] = self.get_readme(owner, repo) or ''
        except Exception as e:
            logger.error(f"Failed to get README: {e}")
        
        # Try other info but don't fail if rate limited
        try:
            analysis['structure'] = self.get_repository_structure(owner, repo, max_depth=2)
        except Exception as e:
            logger.error(f"Failed to get structure: {e}")
        
        try:
            analysis['recent_commits'] = self.get_recent_commits(owner, repo, 3) or []
        except Exception as e:
            logger.error(f"Failed to get commits: {e}")
        
        try:
            analysis['open_issues'] = self.get_issues(owner, repo, 'open', 3) or []
        except Exception as e:
            logger.error(f"Failed to get issues: {e}")
        
        # Analyze tech stack based on files
        package_json = self.get_package_json(owner, repo)
        if package_json:
            analysis['dependencies']['npm'] = package_json.get('dependencies', {})
            analysis['dependencies']['devDependencies'] = package_json.get('devDependencies', {})
            analysis['tech_stack'].append('Node.js/JavaScript')
        
        requirements = self.get_requirements_txt(owner, repo)
        if requirements:
            analysis['dependencies']['python'] = requirements
            analysis['tech_stack'].append('Python')
        
        # Check for other common files
        common_files = ['Dockerfile', 'docker-compose.yml', 'Makefile', 'CMakeLists.txt', 'pom.xml', 'build.gradle']
        for file in common_files:
            if self.get_file_content(owner, repo, file):
                if file.startswith('docker'):
                    analysis['tech_stack'].append('Docker')
                elif file == 'pom.xml':
                    analysis['tech_stack'].append('Java/Maven')
                elif file == 'build.gradle':
                    analysis['tech_stack'].append('Java/Gradle')
                elif file == 'CMakeLists.txt':
                    analysis['tech_stack'].append('C/C++/CMake')
        
        return analysis

    def search_code(self, owner: str, repo: str, query: str, limit: int = 5) -> Optional[List[Dict[str, Any]]]:
        """Search for code in repository"""
        try:
            url = f"{self.base_url}/search/code"
            params = {
                'q': f'{query} repo:{owner}/{repo}',
                'per_page': limit
            }
            response = self.session.get(url, params=params)
            response.raise_for_status()
            return response.json().get('items', [])
        except Exception as e:
            # Log only WARNING level for code search since it's not critical
            if '403' in str(e):
                logger.warning(f"Code search API returned 403 (Forbidden) - this is expected without specific permissions: {e}")
            else:
                logger.debug(f"Code search error: {e}")
            # Return empty list instead of None for graceful degradation
            return []