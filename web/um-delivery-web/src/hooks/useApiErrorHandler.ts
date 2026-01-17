import { toast } from "sonner";
import { useRouter } from "next/navigation";

export function useApiErrorHandler() {
    const router = useRouter();

    const handleError = (error: unknown) => {
        console.error("API Error Caught:", error);

        if (error instanceof Error) {
            if (error.message.includes("CONCURRENCY_ERROR")) {
                toast.error("Order Conflict", {
                    description: "Another driver has updated this order. Refreshing data...",
                    duration: 4000,
                });
                // Auto-refresh the page to get fresh data
                setTimeout(() => {
                    window.location.reload();
                }, 1500);
                return;
            }

            // Generic Error
            toast.error("Error", {
                description: error.message
            });
        } else {
            toast.error("Unknown Error", {
                description: "An unexpected error occurred"
            });
        }
    };

    return { handleError };
}
