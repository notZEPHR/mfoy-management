import {Download, FileText} from "lucide-react";

interface ReportProps {
    label: string;
    desc: string;
    period: string;
}

const DownloadReport = ({ label, desc, period }: ReportProps) => {
    return (
        <div className="border border-border rounded-xl p-4 hover:border-[#C4A84C]/50 hover:shadow-md transition-all group cursor-pointer">
            <div className="w-9 h-9 bg-muted rounded-xl flex items-center justify-center mb-3">
                <FileText size={15} className="text-muted-foreground" />
            </div>
            <p className="text-xs font-bold text-foreground mb-0.5">{label}</p>
            <p className="text-[10px] text-muted-foreground mb-3">{desc}</p>
            <div className="flex items-center justify-between">
                <span className="text-[10px] text-muted-foreground">{period}</span>
                <Download size={12} className="text-muted-foreground group-hover:text-[#C4A84C] transition-colors" />
            </div>
        </div>
    )
}
export default DownloadReport
