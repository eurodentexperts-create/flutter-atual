import { 
  MoreVertical, 
  Euro, 
  BarChart3, 
  Settings, 
  Moon, 
  Sun,
  LogOut,
  Bug
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link } from "wouter";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useTranslation } from "react-i18next";
import { LanguageSelector } from "@/components/language-selector";

export function HeaderMenu() {
  const { user, logoutMutation } = useAuth();
  const { t } = useTranslation();
  const [isDark, setIsDark] = useState(false);

  // Verificar o tema atual ao carregar o componente
  useEffect(() => {
    const isDarkMode = document.documentElement.classList.contains('dark');
    setIsDark(isDarkMode);
  }, []);

  // Função para alternar o tema
  const toggleTheme = () => {
    const root = document.documentElement;
    
    if (isDark) {
      // Mudar para tema claro
      root.classList.remove('dark');
      localStorage.setItem('gsa-theme', 'light');
      setIsDark(false);
    } else {
      // Mudar para tema escuro
      root.classList.add('dark');
      localStorage.setItem('gsa-theme', 'dark');
      setIsDark(true);
    }
  };

  if (!user) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="ghost" 
          size="icon" 
          className="btn-hover-effect rounded-lg p-2.5 bg-white/10 hover:bg-white/20"
          aria-label={t('navigation.menu')}
        >
          <MoreVertical className="h-5 w-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end">
        <DropdownMenuLabel>{t('navigation.dashboard')}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        
        {/* Seletor de Idioma */}
        <div className="p-2">
          <LanguageSelector />
        </div>
        <DropdownMenuSeparator />
        
        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link href="/settings" className="w-full cursor-pointer">
              <Settings className="mr-2 h-4 w-4" />
              <span>{t('navigation.settings')}</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/debug-logs" className="w-full cursor-pointer">
              <Bug className="mr-2 h-4 w-4" />
              <span>Debug Logs</span>
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={toggleTheme} className="cursor-pointer">
            {isDark ? (
              <>
                <Sun className="mr-2 h-4 w-4" />
                <span>{t('theme.light')}</span>
              </>
            ) : (
              <>
                <Moon className="mr-2 h-4 w-4" />
                <span>{t('theme.dark')}</span>
              </>
            )}
          </DropdownMenuItem>
          <DropdownMenuItem 
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
            className="cursor-pointer"
          >
            <LogOut className="mr-2 h-4 w-4" />
            <span>{t('navigation.logout')}</span>
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}