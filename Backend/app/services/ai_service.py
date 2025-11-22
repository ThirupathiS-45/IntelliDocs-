# app/services/ai_service.py
import asyncio
from app.models.settings import settings
from typing import Optional, Dict, Any

try:
    import google.generativeai as genai
except ImportError:
    genai = None

try:
    from .github_service import GitHubService
    from .repository_analyzer import RepositoryAnalyzer
    
    # Initialize services with token from settings
    github_service = GitHubService(token=settings.GITHUB_TOKEN)
    repo_analyzer = RepositoryAnalyzer(github_service)
    services_available = True
except ImportError as e:
    services_available = False
    print(f"Warning: Advanced repository services not available: {e}")

async def ask_ai(prompt: str, repository_info: Optional[Dict[str, Any]] = None) -> str:
    """
    Ask Gemini AI a question with comprehensive repository context
    """
    if not settings.GEMINI_API_KEY:
        return "No Gemini API key configured. Call /auth/set-key first."

    if genai is None:
        return "google-generativeai package is not installed on the server."

    def _call_gemini():
        try:
            genai.configure(api_key=settings.GEMINI_API_KEY)
            
            # Use the working model we identified
            model = genai.GenerativeModel('models/gemini-2.5-flash')
            
            # Generate enhanced prompt with real repository data
            if repository_info and repository_info.get('url') and services_available:
                try:
                    # Get comprehensive repository context
                    repo_context = repo_analyzer.generate_comprehensive_context(repository_info['url'])
                    enhanced_prompt = repo_analyzer.generate_ai_context_prompt(repo_context, prompt)
                except Exception as e:
                    print(f"Error getting repository context: {e}")
                    # Fallback to basic context
                    enhanced_prompt = f"""You are an AI assistant specialized in helping with the {repository_info.get('full_name', 'GitHub')} repository.

Repository Context:
- Repository Name: {repository_info.get('name', 'N/A')}
- Full Name: {repository_info.get('full_name', 'N/A')}
- Owner: {repository_info.get('owner', 'N/A')}
- Repository URL: {repository_info.get('url', 'N/A')}

User question: {prompt}

Provide a detailed, helpful response based on the repository context above."""
            elif repository_info:
                # Basic repository context fallback
                enhanced_prompt = f"""You are an AI assistant specialized in helping with the {repository_info.get('full_name', 'GitHub')} repository.

Repository Context:
- Repository Name: {repository_info.get('name', 'N/A')}
- Full Name: {repository_info.get('full_name', 'N/A')}
- Owner: {repository_info.get('owner', 'N/A')}
- Repository URL: {repository_info.get('url', 'N/A')}

User question: {prompt}

Provide a detailed, helpful response based on the repository context above."""
            else:
                # No repository context
                enhanced_prompt = f"""You are a helpful AI assistant. Please answer the following question:

{prompt}

Provide a detailed, helpful response."""
            
            response = model.generate_content(
                enhanced_prompt,
                generation_config=genai.types.GenerationConfig(
                    max_output_tokens=1000,  # Increased for more detailed responses
                    temperature=0.3,
                )
            )
            
            return response.text.strip()
        except Exception as e:
            return f"AI Service error: {str(e)}"

    return await asyncio.to_thread(_call_gemini)

async def analyze_repository(repo_url: str) -> Dict[str, Any]:
    """
    Perform comprehensive repository analysis
    """
    if not services_available:
        return {"error": "Repository analysis services not available"}
    
    def _analyze():
        try:
            return repo_analyzer.generate_comprehensive_context(repo_url)
        except Exception as e:
            return {"error": f"Analysis error: {str(e)}"}
    
    return await asyncio.to_thread(_analyze)

async def search_repository_code(repo_url: str, query: str) -> Dict[str, Any]:
    """
    Search for code in repository
    """
    if not services_available:
        return {"error": "Repository search services not available"}
    
    def _search():
        try:
            owner, repo = repo_analyzer.extract_owner_repo(repo_url)
            if not owner or not repo:
                return {"error": "Invalid repository URL"}
            
            results = github_service.search_code(owner, repo, query)
            return {"results": results or []}
        except Exception as e:
            return {"error": f"Search error: {str(e)}"}
    
    return await asyncio.to_thread(_search)

async def get_repository_file(repo_url: str, file_path: str) -> Dict[str, Any]:
    """
    Get specific file content from repository
    """
    if not services_available:
        return {"error": "Repository file access services not available"}
    
    def _get_file():
        try:
            owner, repo = repo_analyzer.extract_owner_repo(repo_url)
            if not owner or not repo:
                return {"error": "Invalid repository URL"}
            
            content = github_service.get_file_content(owner, repo, file_path)
            if content:
                return {"content": content, "path": file_path}
            else:
                return {"error": "File not found or inaccessible"}
        except Exception as e:
            return {"error": f"File retrieval error: {str(e)}"}
    
    return await asyncio.to_thread(_get_file)
