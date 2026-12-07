import { SettingsManager } from "./SettingsManager";
import { ShopCard } from "./ShopCard";

export default function SettingsPage() {
    return (
        <div className="space-y-6">
            <ShopCard />
            <SettingsManager />
        </div>
    );
}
