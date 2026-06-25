import { Switch } from "@/components/ui/switch";
import {useNetwork} from "@/components/providers/network-provider";
import {NotificationSettings} from "@/types/utils";

interface SwitchSettingProps {
    id: NotificationSettings;
    title: string;
    description: string;
    isSwitched: boolean;
    onToggle: (id: NotificationSettings, value: boolean) => void;
}

const SwitchSetting = ({ id, title, description, isSwitched, onToggle }: SwitchSettingProps) => {
    const isOnline = useNetwork();



    return (
        <div key={id} className="flex items-center justify-between py-3.5 first:pt-0 last:pb-0">
            <div>
                <p className="text-sm font-semibold text-foreground">{title}</p>
                <p className="text-xs text-muted-foreground">{description}</p>
            </div>
            <Switch
                disabled={!isOnline}
                checked={isSwitched}
                onCheckedChange={(value) => onToggle(id, value)}
                className="cursor-pointer"
            />
        </div>
    )
}
export default SwitchSetting
