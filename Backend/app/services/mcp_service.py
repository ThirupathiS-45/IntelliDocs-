# app/services/mcp_service.py
import asyncio
import shlex

async def query_docs(query: str) -> str:
    """
    Calls `npx mcp-remote "<query>"` and returns stdout or error.
    Make sure Node + npx + mcp-remote are installed on the host.
    """
    cmd = f"npx mcp-remote {shlex.quote(query)}"
    try:
        proc = await asyncio.create_subprocess_shell(
            cmd,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )
        stdout, stderr = await proc.communicate()
        if proc.returncode != 0:
            return f"mcp-remote error: {stderr.decode().strip()}"
        return stdout.decode().strip()
    except Exception as e:
        return f"Error running mcp-remote: {str(e)}"
