'use client'

import { Button } from "./ui/button"
import {useTheme} from "next-themes";
import {Moon, Sun} from "lucide-react";

const ThemeToggle = () => {
    const { theme, setTheme } = useTheme()

    return (
        <Button
            title="theme"
            variant="outline"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="flex items-center bg-background gap-2.5 px-2.5 py-2 rounded-lg text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors text-sm font-medium cursor-pointer"
        >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </Button>
    )
}
export default ThemeToggle
