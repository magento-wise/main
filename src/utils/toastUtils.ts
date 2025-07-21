import { toast } from "@/hooks/use-toast"

export const showErrorToast = (title: string, description?: string) => {
  return toast({
    title,
    description,
    variant: "destructive",
  })
}

export const showSuccessToast = (title: string, description?: string) => {
  return toast({
    title: `✅ ${title}`,
    description,
    variant: "default",
    duration: 4000,
  })
}

export const showCopyableError = (error: any, context?: string) => {
  const errorMessage = error?.message || error?.toString() || "Unknown error"
  const title = context ? `${context} Failed` : "Error"
  
  return toast({
    title,
    description: errorMessage,
    variant: "destructive",
  })
}