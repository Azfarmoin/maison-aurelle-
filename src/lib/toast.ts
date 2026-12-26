export const toast = (message: string) => { if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("aurelle-toast", { detail: message })); };
