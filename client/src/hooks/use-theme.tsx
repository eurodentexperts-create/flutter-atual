import { createContext, useContext, useEffect, useState } from "react";

type Theme = "dark" | "light";

type ThemeContextType = {
  theme: Theme;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => {
    // Verificar se já existe um tema salvo no localStorage
    const savedTheme = localStorage.getItem("gsa-theme");
    // Verificar se o sistema prefere o tema escuro
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    
    // Usar o tema salvo, ou o preferido pelo sistema, ou o tema claro como padrão
    return (savedTheme as Theme) || (prefersDark ? "dark" : "light");
  });

  // Efeito para aplicar a classe de tema no documento
  useEffect(() => {
    const root = document.documentElement;
    
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    
    // Salvar a preferência no localStorage
    localStorage.setItem("gsa-theme", theme);
  }, [theme]);

  // Função para alternar entre os temas
  const toggleTheme = () => {
    setTheme(prevTheme => prevTheme === "light" ? "dark" : "light");
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  
  if (context === undefined) {
    throw new Error("useTheme deve ser usado dentro de um ThemeProvider");
  }
  
  return context;
}