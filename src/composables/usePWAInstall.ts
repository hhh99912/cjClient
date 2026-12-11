import { ref, onMounted, onUnmounted } from "vue"

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>
}

export function usePWAInstall() {
  const deferredPrompt = ref<BeforeInstallPromptEvent | null>(null)
  const isInstalled = ref(false)
  const isAndroid = ref(false)
  const isInstallable = ref(false)

  const checkStandalone = () => {
    if (typeof window === "undefined") return false
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true ||
      document.referrer.includes("android-app://")
    )
  }

  const handleBeforeInstallPrompt = (e: Event) => {
    e.preventDefault()
    deferredPrompt.value = e as BeforeInstallPromptEvent
    isInstallable.value = true
  }

  const handleAppInstalled = () => {
    isInstalled.value = true
    isInstallable.value = false
    deferredPrompt.value = null
  }

  onMounted(() => {
    if (typeof window === "undefined") return

    isInstalled.value = checkStandalone()

    const ua = navigator.userAgent.toLowerCase()
    isAndroid.value = /android/.test(ua)

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt)
    window.addEventListener("appinstalled", handleAppInstalled)
  })

  onUnmounted(() => {
    if (typeof window === "undefined") return
    window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt)
    window.removeEventListener("appinstalled", handleAppInstalled)
  })

  const install = async () => {
    if (!deferredPrompt.value) {
      return false
    }
    await deferredPrompt.value.prompt()
    const { outcome } = await deferredPrompt.value.userChoice
    if (outcome === "accepted") {
      isInstalled.value = true
      deferredPrompt.value = null
      isInstallable.value = false
      return true
    }
    return false
  }

  return {
    isInstallable,
    isInstalled,
    isAndroid,
    install
  }
}
