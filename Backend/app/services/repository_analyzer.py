from typing import Dict, List, Optional, Any
import re
import logging
from .github_service import GitHubService

logger = logging.getLogger(__name__)

class RepositoryAnalyzer:
    def __init__(self, github_service: GitHubService):
        self.github = github_service
    
    def extract_owner_repo(self, repo_url: str) -> tuple[Optional[str], Optional[str]]:
        """Extract owner and repo name from GitHub URL"""
        patterns = [
            r'github\.com/([^/]+)/([^/]+?)(?:\.git)?/?$',
            r'github\.com/([^/]+)/([^/]+)',
            r'^([^/]+)/([^/]+)$'  # Direct owner/repo format
        ]
        
        for pattern in patterns:
            match = re.search(pattern, repo_url)
            if match:
                return match.group(1), match.group(2)
        return None, None
    
    def get_project_type(self, structure: Dict[str, Any], dependencies: Dict[str, Any]) -> str:
        """Determine project type based on structure and dependencies"""
        if 'package.json' in structure:
            return 'Node.js/JavaScript'
        elif 'requirements.txt' in structure or 'setup.py' in structure or 'pyproject.toml' in structure:
            return 'Python'
        elif 'pom.xml' in structure:
            return 'Java/Maven'
        elif 'build.gradle' in structure:
            return 'Java/Gradle'
        elif 'Cargo.toml' in structure:
            return 'Rust'
        elif 'go.mod' in structure:
            return 'Go'
        elif 'CMakeLists.txt' in structure:
            return 'C/C++'
        elif 'Dockerfile' in structure:
            return 'Docker/Containerized'
        else:
            return 'Unknown'
    
    def analyze_code_patterns(self, owner: str, repo: str) -> Dict[str, Any]:
        """Analyze common code patterns and frameworks"""
        patterns = {}
        
        # Check for common frameworks/libraries
        framework_searches = {
            'React': ['react', 'jsx', 'tsx'],
            'Vue': ['vue', 'vuejs'],
            'Angular': ['angular', '@angular'],
            'Express': ['express'],
            'Django': ['django'],
            'Flask': ['flask'],
            'FastAPI': ['fastapi'],
            'Spring': ['@SpringBootApplication', 'spring-boot'],
            'Docker': ['FROM ', 'COPY ', 'RUN ']
        }
        
        for framework, queries in framework_searches.items():
            for query in queries:
                try:
                    results = self.github.search_code(owner, repo, query, 1)
                    if results and len(results) > 0:
                        patterns[framework] = True
                        break
                except:
                    # Silently skip if search fails
                    pass
        
        return patterns
    
    def get_file_summary(self, owner: str, repo: str, important_files: List[str]) -> Dict[str, str]:
        """Get content summary of important files"""
        summaries = {}
        
        for file_path in important_files:
            content = self.github.get_file_content(owner, repo, file_path)
            if content:
                # Truncate large files
                if len(content) > 2000:
                    content = content[:2000] + "\n... (truncated)"
                summaries[file_path] = content
        
        return summaries
    
    def generate_comprehensive_context(self, repo_url: str) -> Dict[str, Any]:
        """Generate comprehensive repository context for AI"""
        owner, repo = self.extract_owner_repo(repo_url)
        if not owner or not repo:
            return {"error": "Invalid repository URL"}
        
        try:
            # Get comprehensive analysis with error handling
            analysis = self.github.analyze_repository(owner, repo)
            
            if analysis and analysis.get('basic_info'):
                basic_info = analysis.get('basic_info', {})
                if not basic_info:
                    return self.create_fallback_context(owner, repo, repo_url)
                
                # Analyze code patterns (may fail due to rate limits)
                code_patterns = {}
                try:
                    code_patterns = self.analyze_code_patterns(owner, repo)
                except Exception as e:
                    pass
                
                # Determine important files to analyze
                important_files = ['README.md', 'package.json', 'requirements.txt', 'Dockerfile']
                file_summaries = {}
                try:
                    file_summaries = self.get_file_summary(owner, repo, important_files)
                except Exception as e:
                    pass
                
                # Get project type
                project_type = self.get_project_type(analysis.get('structure', {}), analysis.get('dependencies', {}))
                
                # Safely access owner info
                owner_info = basic_info.get('owner', {}) or {}
                owner_login = owner_info.get('login') if isinstance(owner_info, dict) else None
                
                context = {
                    'repository': {
                        'full_name': basic_info.get('full_name'),
                        'name': basic_info.get('name'),
                        'owner': owner_login,
                        'description': basic_info.get('description'),
                        'language': basic_info.get('language'),
                        'stars': basic_info.get('stargazers_count', 0),
                        'forks': basic_info.get('forks_count', 0),
                        'open_issues': basic_info.get('open_issues_count', 0),
                        'created_at': basic_info.get('created_at'),
                        'updated_at': basic_info.get('updated_at'),
                        'url': basic_info.get('html_url')
                    },
                    'project_type': project_type,
                    'tech_stack': analysis.get('tech_stack', []) + list(code_patterns.keys()),
                    'structure': analysis.get('structure', {}),
                    'dependencies': analysis.get('dependencies', {}),
                    'readme_content': analysis.get('readme', ''),
                    'recent_commits': analysis.get('recent_commits', []),
                    'open_issues': analysis.get('open_issues', []),
                    'important_files': file_summaries,
                    'code_patterns': code_patterns
                }
                
                return context
            else:
                # Fallback to basic context when API limits are hit
                return self.create_fallback_context(owner, repo, repo_url)
        
        except Exception as e:
            # Create fallback context with available information
            return self.create_fallback_context(owner, repo, repo_url)
    
    def create_fallback_context(self, owner: str, repo: str, repo_url: str) -> Dict[str, Any]:
        """Create basic context when API calls fail (rate limits, etc.)"""
        return {
            'repository': {
                'full_name': f"{owner}/{repo}",
                'name': repo,
                'owner': owner,
                'description': f"GitHub repository {owner}/{repo}",
                'language': 'Unknown',
                'stars': 0,
                'forks': 0,
                'open_issues': 0,
                'url': repo_url
            },
            'project_type': 'Unknown',
            'tech_stack': [],
            'structure': {},
            'dependencies': {},
            'readme_content': '',
            'recent_commits': [],
            'open_issues': [],
            'important_files': {},
            'code_patterns': {},
            'note': 'Limited information available due to API constraints'
        }
    
    def generate_ai_context_prompt(self, context: Dict[str, Any], user_question: str) -> str:
        """Generate enhanced AI prompt with repository context"""
        try:
            if context.get('error'):
                return f"I encountered an error accessing the repository: {context['error']}. Please check the repository URL and try again. User question: {user_question}"
            
            repo_info = context.get('repository', {})
            if not repo_info:
                return f"Unable to retrieve repository information. User question: {user_question}"
            
            # Safely get repository info with defaults
            full_name = repo_info.get('full_name', 'Unknown Repository')
            repo_name = repo_info.get('name', 'Unknown')
            
            # Create a more concise prompt to avoid Gemini API limits
            prompt = f"""You are an AI assistant with expertise in the {full_name} repository.

REPOSITORY: {repo_name} ({full_name})
DESCRIPTION: {repo_info.get('description', 'GitHub repository')[:200]}
LANGUAGE: {repo_info.get('language', 'Multiple languages')}
TYPE: {context.get('project_type', 'Software project')}

"""
            
            # Add key information if available
            if context.get('note'):
                prompt += f"NOTE: {context['note']}\n"
            
            # Add README preview if available
            if context.get('readme_content') and len(context['readme_content'].strip()) > 0:
                readme_preview = context['readme_content'][:800]
                prompt += f"README OVERVIEW:\n{readme_preview}...\n\n"
            
            # Add tech stack if available
            if context.get('tech_stack') and len(context['tech_stack']) > 0:
                prompt += f"TECHNOLOGIES: {', '.join(context['tech_stack'][:5])}\n\n"
            
            prompt += f"""As a knowledgeable assistant for this repository, provide helpful, specific advice about:
- Code architecture and best practices
- Project structure and organization  
- Dependencies and technologies used
- Implementation strategies and solutions

USER QUESTION: {user_question}

RESPONSE: Provide a detailed, practical answer based on this repository context."""
            
            return prompt
        except Exception as e:
            # Fallback to simple prompt if context processing fails
            logger.debug(f"Error generating AI context prompt: {e}")
            return f"You are a helpful AI assistant. Please answer the following question: {user_question}"
    
    def _format_structure_for_prompt(self, structure: Dict[str, Any], max_depth: int = 2, current_depth: int = 0) -> str:
        """Format repository structure for AI prompt"""
        if current_depth >= max_depth:
            return ""
        
        formatted = ""
        for name, info in structure.items():
            indent = "  " * current_depth
            if info['type'] == 'directory':
                formatted += f"{indent}{name}/\n"
                if current_depth < max_depth - 1:
                    formatted += self._format_structure_for_prompt(
                        info.get('contents', {}), 
                        max_depth, 
                        current_depth + 1
                    )
            else:
                formatted += f"{indent}{name}\n"
        
        return formatted