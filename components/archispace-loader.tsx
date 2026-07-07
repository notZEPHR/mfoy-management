import { useEffect, useState } from "react"

const ArchispaceLoader = ({ text, size = 90 }: { text: string, size?: number }) => {
    const [dots, setDots] = useState("")

    useEffect(() => {
        const interval = setInterval(() => {
            setDots(d => (d.length >= 3 ? "" : d + "."))
        }, 400)
        return () => clearInterval(interval)
    }, [])

    return (
        <div className="flex flex-col items-center justify-center h-screen bg-background gap-2">
            <div
                role="status"
                aria-label="Loading"
                style={{ width: size, height: size }}
                className="relative"
            >
                <svg viewBox="0 0 160 160" className="w-full h-full">
                    <g transform="translate(80 80)">
                        <g className="orbit d1"><rect x="-22" y="-22" width="44" height="44" rx="6" transform="rotate(45)" fill="#6C7CD8" /></g>
                        <g className="orbit d2"><rect x="-22" y="-22" width="44" height="44" rx="6" transform="rotate(45)" fill="#5BA7E8" /></g>
                        <g className="orbit d3"><rect x="-22" y="-22" width="44" height="44" rx="6" transform="rotate(45)" fill="#6C7CD8" /></g>
                        <g className="orbit d4"><rect x="-22" y="-22" width="44" height="44" rx="6" transform="rotate(45)" fill="#5BA7E8" /></g>
                    </g>
                </svg>
            </div>

            <p className="text-muted-foreground text-lg">
                {text}
                <span className="inline-block w-4 text-left">{dots}</span>
            </p>

            <style>{`
                .orbit { animation: orbit 2.2s ease-in-out infinite; }
                .d2 { animation-delay: -0.55s; }
                .d3 { animation-delay: -1.1s; }
                .d4 { animation-delay: -1.65s; }
                @keyframes orbit {
                    0%   { transform: translate(0px, -34px); }
                    5%   { transform: translate(0px, -34px); }
                    25%  { transform: translate(34px, 0px); }
                    30%  { transform: translate(34px, 0px); }
                    50%  { transform: translate(0px, 34px); }
                    55%  { transform: translate(0px, 34px); }
                    75%  { transform: translate(-34px, 0px); }
                    80%  { transform: translate(-34px, 0px); }
                    100% { transform: translate(0px, -34px); }
                }
                @media (prefers-reduced-motion: reduce) {
                    .orbit { animation: none; }
                    .d1 { transform: translate(0px, -34px); }
                    .d2 { transform: translate(34px, 0px); }
                    .d3 { transform: translate(0px, 34px); }
                    .d4 { transform: translate(-34px, 0px); }
                }
            `}</style>
        </div>
    )
}

export default ArchispaceLoader