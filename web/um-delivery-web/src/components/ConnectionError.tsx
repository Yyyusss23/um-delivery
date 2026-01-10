import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ConnectionErrorProps {
    message?: string;
    onRetry?: () => void;
}

export function ConnectionError({ message, onRetry }: ConnectionErrorProps) {
    return (
        <div className="flex flex-col items-center justify-center p-6 text-center rounded-lg border bg-card text-card-foreground shadow-sm my-4">
            <div className="p-2 bg-red-100 rounded-full mb-3">
                <AlertCircle className="h-6 w-6 text-red-600" />
            </div>
            <h3 className="text-lg font-semibold mb-1">API unreachable</h3>
            <p className="text-sm text-muted-foreground mb-4 max-w-sm">
                {message || "Could not connect to the server."}
            </p>
            {onRetry && (
                <Button onClick={onRetry} variant="outline" size="sm" className="gap-2">
                    <RefreshCw className="h-3 w-3" />
                    Retry
                </Button>
            )}
        </div>
    );
}
