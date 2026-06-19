'use client'

import { Button } from "./ui/button"
import {useTheme} from "next-themes";
import {Moon, Sun} from "lucide-react";

const ThemeToggle = () => {
    const { theme, setTheme } = useTheme()

    return (
        <Button
            title="theme"
            variant="ghost"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="flex items-center shadow-md bg-background gap-2.5 px-2.5 py-2 styled-shape rounded-lg text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors text-sm font-medium cursor-pointer active:scale-95 active:translate-y-0.5 active:shadow-sm"
        >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </Button>
    )
}
export default ThemeToggle
