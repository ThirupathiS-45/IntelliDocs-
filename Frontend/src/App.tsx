import { useState, useEffect } from 'react';
import { ThemeProvider } from './contexts/ThemeContext';
import { Dashboard } from './pages/Dashboard';
import { Chat } from './pages/Chat';

function App() {
  const [currentPage, setCurrentPage] = useState<'dashboard' | 'chat'>(() => {
    const path = window.location.pathname;
    return path === '/chat' ? 'chat' : 'dashboard';
  });

  useEffect(() => {
    const handleNavigation = () => {
      const path = window.location.pathname;
      setCurrentPage(path === '/chat' ? 'chat' : 'dashboard');
    };

    window.addEventListener('popstate', handleNavigation);

    const originalPushState = history.pushState;
    history.pushState = function(...args) {
      originalPushState.apply(history, args);
      handleNavigation();
    };

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const anchor = target.closest('a');

      if (anchor && anchor.href && anchor.href.startsWith(window.location.origin)) {
        const path = new URL(anchor.href).pathname;
        if (path === '/chat' || path === '/') {
          e.preventDefault();
          history.pushState(null, '', anchor.href);
          handleNavigation();
        }
      }
    };

    document.addEventListener('click', handleClick);

    return () => {
      window.removeEventListener('popstate', handleNavigation);
      document.removeEventListener('click', handleClick);
      history.pushState = originalPushState;
    };
  }, []);

  return (
    <ThemeProvider>
      {currentPage === 'chat' ? <Chat /> : <Dashboard />}
    </ThemeProvider>
  );
}

export default App;
