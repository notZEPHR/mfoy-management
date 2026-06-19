import {DotLottieReact} from "@lottiefiles/dotlottie-react"
import { useEffect, useState } from "react"

const ArchispaceLoader = () => {
    const [dots, setDots] = useState("")

    useEffect(() => {
        const interval = setInterval(() => {
            setDots(d => d.length >= 3 ? "" : d + ".")
        }, 400)
        return () => clearInterval(interval)
    }, [])

    return (
        <div className="flex flex-col items-center justify-center h-screen bg-background gap-1">
            <DotLottieReact
                src="/animations/loading.lottie"
                loop
                autoplay
                style={{ width: 120, height: 120 }}
            />
            <div className="text-center -mt-2">
                <p className="text-muted-foreground text-lg w-32 text-center">
                    Signing in
                    <span className="inline-block w-4 text-left">{dots}</span>
                </p>
            </div>
        </div>
    )
}
export default ArchispaceLoader
