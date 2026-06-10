import { Button } from "@/components/ui/button"
import Link from "next/link"

const Forbidden = () => {
    return (
        <main className="flex items-center justify-center px-4 text-center h-screen overflow-y-hidden">
            <div className="space-y-8">
                <div className="space-y-2">
                    <h1 className="text-4xl font-bold text-ring">403 - Forbidden</h1>
                    <p className="text-muted-foreground">
                        You don&apos;t have permission to view this page.
                    </p>
                </div>
                <div>
                    <Button render={<Link href="/">Go to Dashboard</Link>}/>
                </div>
            </div>
        </main>
    )
}
export default Forbidden
