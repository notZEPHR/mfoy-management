import {Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle} from "@/components/ui/empty";
import Link from "next/link";

const NotFound = () => {
    return (
        <main
            className="relative flex min-h-screen w-full items-center justify-center overflow-hidden
                 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.1),transparent_70%)]
                 text-foreground"
        >
            <Empty>
                <EmptyHeader>
                    <EmptyTitle className="font-extrabold text-8xl text-ring">404</EmptyTitle>
                    <EmptyDescription className="whitespace-nowrap text-center">
                        The page you&apos;re looking for might have been <br/>
                        moved or doesn&apos;t exist.
                    </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                    <div className="flex gap-2">
                        <Link
                            href="/"
                            className="flex items-center gap-2 bg-ring hover:bg-ring/90 text-background px-5 py-2 rounded font-semibold"
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="w-5 h-5"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M3 12l9-9 9 9M4 10v10h16V10"
                                />
                            </svg>
                            Go Home
                        </Link>
                    </div>
                </EmptyContent>
            </Empty>
        </main>
    )
}
export default NotFound
