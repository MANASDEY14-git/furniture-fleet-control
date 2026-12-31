import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';

export default function ThemeToggle() {
  const { theme, setTheme, systemTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Ensure component renders only on client side to avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const currentTheme = theme === 'system' ? systemTheme : theme;

  const toggleTheme = () => {
    setTheme(currentTheme === 'dark' ? 'light' : 'dark');
  };

  return (
    <button
      onClick={toggleTheme}
      className="inline-flex h-10 w-10 sm:h-auto sm:w-auto items-center justify-center rounded-md border border-muted-foreground hover:bg-muted transition-colors sm:px-3 sm:py-1"
      aria-label="Toggle theme"
    >
      <span aria-hidden="true">{currentTheme === 'dark' ? '🌙' : '☀️'}</span>
      <span className="hidden sm:inline sm:ml-1">{currentTheme === 'dark' ? 'Dark' : 'Light'}</span>
    </button>
  );
}
