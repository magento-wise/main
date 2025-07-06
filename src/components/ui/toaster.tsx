import { useToast } from "@/hooks/use-toast"
import {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast"
import { Copy, Check } from "lucide-react"
import { useState } from "react"

export function Toaster() {
  const { toasts } = useToast()
  const [copiedIds, setCopiedIds] = useState<string[]>([])

  const copyToClipboard = async (text: string, toastId: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedIds(prev => [...prev, toastId])
      setTimeout(() => {
        setCopiedIds(prev => prev.filter(id => id !== toastId))
      }, 2000)
    } catch (err) {
      console.error('Failed to copy text: ', err)
    }
  }

  const getErrorText = (title: any, description: any) => {
    const titleText = typeof title === 'string' ? title : ''
    const descText = typeof description === 'string' ? description : ''
    return [titleText, descText].filter(Boolean).join('\n')
  }

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, variant, ...props }) {
        const isError = variant === 'destructive'
        const errorText = isError ? getErrorText(title, description) : ''
        const isCopied = copiedIds.includes(id)
        
        return (
          <Toast key={id} variant={variant} {...props}>
            <div className="grid gap-1 flex-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <ToastDescription>{description}</ToastDescription>
              )}
            </div>
            <div className="flex items-center gap-2">
              {isError && errorText && (
                <ToastAction
                  altText="Copy error message"
                  onClick={() => copyToClipboard(errorText, id)}
                  className="h-8 w-8 p-0 hover:bg-red-700/20"
                >
                  {isCopied ? (
                    <Check className="h-3 w-3 text-green-400" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </ToastAction>
              )}
              {action}
            </div>
            <ToastClose />
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}
