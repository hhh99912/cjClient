<script lang="ts" setup>
import { reactive, ref, onMounted } from "vue"
import { useRouter } from "vue-router"
import { useUserStore } from "@/store/modules/user"
import { type FormInstance, type FormRules } from "element-plus"
import ThemeSwitch from "@/components/ThemeSwitch/index.vue"
import { useFocus } from "./hooks/useFocus"
import { setServerIp, getServerIp, setAppMode, type AppMode } from "@/api/config"

const router = useRouter()
const { handleBlur, handleFocus } = useFocus()

const loginFormRef = ref<FormInstance | null>(null)
const loading = ref(false)
const loginMode = ref<AppMode>("production")

/** Login form data */
const loginFormData = reactive({
  username: "admin",
  password: "12345678",
  ip1: "",
  ip2: "",
  ip3: "",
  ip4: ""
})

/** Per-segment validation states */
const segValid = reactive<Record<number, boolean | null>>({ 1: null, 2: null, 3: null, 4: null })

/** IP segment regex (0-255) */
const ipSegmentPattern = /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/

/** Form rules */
const loginFormRules: FormRules = {
  username: [{ required: true, message: "Please enter username", trigger: "blur" }],
  password: [
    { required: true, message: "Please enter password", trigger: "blur" },
    { min: 8, max: 16, message: "Length should be 8-16 characters", trigger: "blur" }
  ],
  ip1: [
    { required: true, message: "Required", trigger: "blur" },
    { pattern: ipSegmentPattern, message: "0-255", trigger: "blur" }
  ],
  ip2: [
    { required: true, message: "Required", trigger: "blur" },
    { pattern: ipSegmentPattern, message: "0-255", trigger: "blur" }
  ],
  ip3: [
    { required: true, message: "Required", trigger: "blur" },
    { pattern: ipSegmentPattern, message: "0-255", trigger: "blur" }
  ],
  ip4: [
    { required: true, message: "Required", trigger: "blur" },
    { pattern: ipSegmentPattern, message: "0-255", trigger: "blur" }
  ]
}

/** Strict IP segment validation */
const validateSegment = (index: number): boolean => {
  const key = `ip${index}` as keyof typeof loginFormData
  const val = parseInt(loginFormData[key] as string, 10)
  if (loginFormData[key] === "") {
    segValid[index] = null
    return false
  }
  if (isNaN(val) || val < 0 || val > 255) {
    segValid[index] = false
    return false
  }
  segValid[index] = true
  return true
}

/** Get CSS class for IP segment input based on validation state */
const segClass = (index: number): string => {
  const s = segValid[index]
  if (s === true) return "is-valid"
  if (s === false) return "is-error"
  return ""
}

/** IP input handler: strip non-digits, clamp 0-255, auto-advance */
const handleIpInput = (index: number, _event: any) => {
  const key = `ip${index}` as keyof typeof loginFormData
  let val = (loginFormData[key] as string).replace(/\D/g, "")
  const num = parseInt(val, 10)

  // Clamp
  if (!isNaN(num) && val.length >= 3 && num > 255) {
    val = "255"
  }
  // Also handle 3-digit values like 256-299 -> clamp to 255
  if (val.length === 3 && !isNaN(num) && (num < 0 || num > 255)) {
    val = "255"
  }

  loginFormData[key] = val as any
  validateSegment(index)

  // Auto-advance at 3 digits
  if (val.length === 3) {
    const next = document.querySelector(`#ip${index + 1}`) as HTMLInputElement | null
    if (next) {
      next.focus()
      next.select()
    }
  }
}

/** IP paste detection */
const handleIpPaste = (event: any) => {
  const text = event.clipboardData.getData("text")
  const m = text.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (m) {
    event.preventDefault()
    loginFormData.ip1 = m[1]
    loginFormData.ip2 = m[2]
    loginFormData.ip3 = m[3]
    loginFormData.ip4 = m[4]
    for (let i = 1; i <= 4; i++) validateSegment(i)
  }
}

/** Switch running mode */
const handleModeChange = (mode: AppMode) => {
  loginMode.value = mode
  if (mode === "test") {
    const segs = [loginFormData.ip1, loginFormData.ip2, loginFormData.ip3, loginFormData.ip4]
    if (segs.some((s) => !ipSegmentPattern.test(s))) {
      loginFormData.ip1 = "127"
      loginFormData.ip2 = "0"
      loginFormData.ip3 = "0"
      loginFormData.ip4 = "1"
      for (let i = 1; i <= 4; i++) validateSegment(i)
    }
  }
}

/** Login */
const handleLogin = () => {
  if (loginMode.value === "test") {
    handleModeChange("test")
  }
  loginFormRef.value?.validate((valid: boolean) => {
    if (valid) {
      setAppMode(loginMode.value)
      if (loginMode.value === "production") {
        const fullIp = `${loginFormData.ip1}.${loginFormData.ip2}.${loginFormData.ip3}.${loginFormData.ip4}`
        setServerIp(fullIp)
      }
      loading.value = true
      useUserStore()
        .login({ username: loginFormData.username, password: loginFormData.password })
        .then(() => router.push({ path: "/" }))
        .catch(() => {
          loginFormData.password = ""
        })
        .finally(() => {
          loading.value = false
        })
    }
  })
}

/** Load saved IP */
onMounted(() => {
  const savedIp = getServerIp()
  if (savedIp) {
    const parts = savedIp.split(".")
    if (parts.length === 4) {
      loginFormData.ip1 = parts[0]
      loginFormData.ip2 = parts[1]
      loginFormData.ip3 = parts[2]
      loginFormData.ip4 = parts[3]
      for (let i = 1; i <= 4; i++) validateSegment(i)
    }
  }
})
</script>

<template>
  <div class="login-container">
    <!-- Background layers -->
    <div class="login-bg">
      <div class="bg-gradient" />
      <div class="bg-glow" />
      <div class="grid-overlay" />
      <div class="grid-nodes" />
      <div class="towers-bg">
        <svg class="tower" viewBox="0 0 120 280" fill="none" stroke="#0088ff" stroke-width="1.2" opacity="0.6">
          <path d="M60 0 L45 40 L75 40 Z" />
          <path d="M40 40 L80 40 L90 80 L30 80 Z" />
          <path d="M30 80 L90 80 L100 120 L20 120 Z" />
          <path d="M35 60 L85 60" />
          <path d="M55 40 L55 280" stroke-width="0.8" />
          <path d="M65 40 L65 280" stroke-width="0.8" />
          <path d="M30 80 L30 280" stroke-width="0.6" opacity="0.4" />
          <path d="M90 80 L90 280" stroke-width="0.6" opacity="0.4" />
          <path d="M55 120 L30 200" stroke-width="0.4" opacity="0.3" />
          <path d="M65 120 L90 200" stroke-width="0.4" opacity="0.3" />
          <path d="M55 160 L20 240" stroke-width="0.4" opacity="0.3" />
          <path d="M65 160 L100 240" stroke-width="0.4" opacity="0.3" />
        </svg>
        <svg
          class="tower"
          viewBox="0 0 120 280"
          fill="none"
          stroke="#0088ff"
          stroke-width="1.2"
          opacity="0.5"
          style="height: 45%"
        >
          <path d="M60 0 L45 40 L75 40 Z" />
          <path d="M40 40 L80 40 L90 80 L30 80 Z" />
          <path d="M30 80 L90 80 L100 120 L20 120 Z" />
          <path d="M35 60 L85 60" />
          <path d="M55 40 L55 280" stroke-width="0.8" />
          <path d="M65 40 L65 280" stroke-width="0.8" />
          <path d="M30 80 L30 280" stroke-width="0.6" opacity="0.4" />
          <path d="M90 80 L90 280" stroke-width="0.6" opacity="0.4" />
        </svg>
        <svg
          class="tower"
          viewBox="0 0 120 280"
          fill="none"
          stroke="#0088ff"
          stroke-width="1.2"
          opacity="0.4"
          style="height: 65%"
        >
          <path d="M60 0 L45 40 L75 40 Z" />
          <path d="M40 40 L80 40 L90 80 L30 80 Z" />
          <path d="M30 80 L90 80 L100 120 L20 120 Z" />
          <path d="M35 60 L85 60" />
          <path d="M55 40 L55 280" stroke-width="0.8" />
          <path d="M65 40 L65 280" stroke-width="0.8" />
          <path d="M30 80 L30 280" stroke-width="0.6" opacity="0.4" />
          <path d="M90 80 L90 280" stroke-width="0.6" opacity="0.4" />
        </svg>
      </div>
      <div class="power-lines"><i /><i /><i /></div>
      <div class="circuit-layer">
        <span class="c-node" /><span class="c-node" /><span class="c-node" /><span class="c-node" />
        <span class="c-node" /><span class="c-node" /><span class="c-node" /><span class="c-node" />
        <span class="c-trace h" style="top: 18%; left: 12%; width: 28%" />
        <span class="c-trace v" style="top: 18%; left: 12%; height: 7%" />
        <span class="c-trace h" style="top: 60%; left: 8%; width: 47%" />
        <span class="c-trace v" style="top: 55%; left: 85%; height: 45%" />
        <span class="c-trace v" style="top: 15%; left: 78%; height: 30%" />
        <span class="c-trace h" style="top: 45%; left: 55%; width: 30%" />
      </div>
      <div class="particles">
        <span class="p" /><span class="p" /><span class="p" /><span class="p" /> <span class="p" /><span
          class="p"
        /><span class="p" /><span class="p" />
      </div>
    </div>

    <ThemeSwitch class="theme-switch" />

    <div class="login-card-outer">
      <div class="card-ring" />
      <div class="login-card">
        <div class="corner tl" />
        <div class="corner tr" />
        <div class="corner bl" />
        <div class="corner br" />

        <div class="branding">
          <!-- <div class="brand-company">— KND —</div> -->
          <div class="brand-main">
            <span class="brand-knd">KND</span>
            <!-- <span class="brand-bolt">⚡</span> -->
            <span class="brand-bolt" />
            <span class="brand-pskx">PSKX</span>
          </div>
          <!-- <div class="brand-divider"></div>
          <div class="brand-subtitle">POWER COMMUNICATION SYSTEM</div> -->
        </div>

        <div class="form-body">
          <el-form
            ref="loginFormRef"
            :model="loginFormData"
            :rules="loginFormRules"
            @keyup.enter="handleLogin"
            label-position="top"
          >
            <!-- 运行模式选择 (默认生产模式) -->
            <div class="mode-section">
              <div class="mode-header">
                <span class="mode-label">运行模式</span>
                <span class="mode-hint" :class="{ 'is-test': loginMode === 'test' }">
                  {{ loginMode === "test" ? "本地光伏仿真数据 · 免后端" : "直连采集服务端接口" }}
                </span>
              </div>
              <div class="mode-switch">
                <button
                  type="button"
                  class="mode-btn"
                  :class="{ active: loginMode === 'production' }"
                  @click="handleModeChange('production')"
                >
                  <span class="mode-dot" />
                  生产模式
                </button>
                <button
                  type="button"
                  class="mode-btn"
                  :class="{ active: loginMode === 'test', 'test-btn': true }"
                  @click="handleModeChange('test')"
                >
                  <span class="mode-dot" />
                  测试模式 (光伏仿真)
                </button>
              </div>
            </div>

            <!-- IP Section (Redesigned) -->
            <div class="ip-section" :class="{ 'is-virtual': loginMode === 'test' }">
              <div class="ip-section-header">
                <span class="ip-section-label">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <rect x="2" y="6" width="20" height="12" rx="2" />
                    <circle cx="12" cy="12" r="2" />
                    <path d="M2 10h4" />
                    <path d="M18 10h4" />
                    <path d="M8 14h3" />
                    <path d="M13 14h3" />
                  </svg>
                  {{ loginMode === "test" ? "VIRTUAL NODE (LOCAL MOCK)" : "SERVER IP" }}
                </span>
                <span v-if="loginMode === 'test'" class="ip-badge badge-valid">OFFLINE PV SIM</span>
              </div>
              <el-form-item prop="ip1" class="ip-form-item">
                <div class="ip-group" @paste="handleIpPaste">
                  <div class="ip-seg-wrap">
                    <el-input
                      v-model.trim="loginFormData.ip1"
                      placeholder="000"
                      maxlength="3"
                      class="ip-seg"
                      id="ip1"
                      :disabled="loginMode === 'test'"
                      :class="segClass(1)"
                      @input="handleIpInput(1, $event)"
                      @blur="validateSegment(1)"
                    />
                    <!-- <span class="ip-seg-hint" :class="segHintClass(1)">000</span> -->
                  </div>
                  <span class="ip-dot">•</span>
                  <div class="ip-seg-wrap">
                    <el-input
                      v-model.trim="loginFormData.ip2"
                      placeholder="000"
                      maxlength="3"
                      class="ip-seg"
                      id="ip2"
                      :disabled="loginMode === 'test'"
                      :class="segClass(2)"
                      @input="handleIpInput(2, $event)"
                      @blur="validateSegment(2)"
                    />
                    <!-- <span class="ip-seg-hint" :class="segHintClass(2)">000</span> -->
                  </div>
                  <span class="ip-dot">•</span>
                  <div class="ip-seg-wrap">
                    <el-input
                      v-model.trim="loginFormData.ip3"
                      placeholder="000"
                      maxlength="3"
                      class="ip-seg"
                      id="ip3"
                      :disabled="loginMode === 'test'"
                      :class="segClass(3)"
                      @input="handleIpInput(3, $event)"
                      @blur="validateSegment(3)"
                    />
                    <!-- <span class="ip-seg-hint" :class="segHintClass(3)">000</span> -->
                  </div>
                  <span class="ip-dot">•</span>
                  <div class="ip-seg-wrap">
                    <el-input
                      v-model.trim="loginFormData.ip4"
                      placeholder="000"
                      maxlength="3"
                      class="ip-seg"
                      id="ip4"
                      :disabled="loginMode === 'test'"
                      :class="segClass(4)"
                      @input="handleIpInput(4, $event)"
                      @blur="validateSegment(4)"
                    />
                    <!-- <span class="ip-seg-hint" :class="segHintClass(4)">000</span> -->
                  </div>
                </div>
              </el-form-item>
            </div>

            <!-- Username -->
            <el-form-item prop="username">
              <el-input
                v-model.trim="loginFormData.username"
                placeholder="Username"
                type="text"
                tabindex="1"
                size="large"
              >
                <template #prefix>
                  <svg
                    class="input-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="3" />
                    <path d="M9 9l3 3-3 3" />
                    <path d="M15 15h-3" />
                    <circle cx="15" cy="9" r="1" fill="currentColor" />
                  </svg>
                </template>
              </el-input>
            </el-form-item>

            <!-- Password -->
            <el-form-item prop="password">
              <el-input
                v-model.trim="loginFormData.password"
                placeholder="Password"
                type="password"
                tabindex="2"
                size="large"
                show-password
                @blur="handleBlur"
                @focus="handleFocus"
              >
                <template #prefix>
                  <svg
                    class="input-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="M12 2l7 4v5c0 5-3.5 9.7-7 11-3.5-1.3-7-6-7-11V6l7-4z" />
                    <path d="M12 10v4" />
                    <path d="M12 17v1" />
                  </svg>
                </template>
              </el-input>
            </el-form-item>

            <el-button :loading="loading" type="primary" size="large" class="login-btn" @click.prevent="handleLogin">
              <!-- <span v-if="!loading" class="btn-bolt">⚡</span> -->
              <span>{{ loading ? "AUTHENTICATING..." : loginMode === "test" ? "LOGIN (TEST MODE)" : "LOGIN" }}</span>
            </el-button>
          </el-form>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
// Colors
$eb: #00aaff;
$ec: #00ccff;
$eg: #ffd700;
$bg-dark: #050812;
$bg-card: rgba(8, 16, 40, 0.75);

/* ---- Container ---- */
.login-container {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 16px 0;
  background: $bg-dark;
}

/* ---- Background ---- */
.login-bg {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;

  .bg-gradient {
    position: absolute;
    inset: 0;
    background: linear-gradient(160deg, #030612 0%, #081024 20%, #0c1a35 45%, #061020 65%, #030612 100%);
  }
  .bg-glow {
    position: absolute;
    inset: 0;
    background: radial-gradient(ellipse 60% 50% at 30% 50%, rgba(0, 100, 200, 0.06) 0%, transparent 60%),
      radial-gradient(ellipse 40% 40% at 70% 30%, rgba(0, 150, 255, 0.04) 0%, transparent 50%),
      radial-gradient(ellipse 50% 30% at 50% 80%, rgba(0, 180, 255, 0.03) 0%, transparent 50%);
  }
  .grid-overlay {
    position: absolute;
    inset: 0;
    background-image: linear-gradient(rgba(0, 160, 255, 0.04) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0, 160, 255, 0.04) 1px, transparent 1px);
    background-size: 50px 50px;
    animation: gridPulse 10s ease-in-out infinite;
  }
  @keyframes gridPulse {
    0%,
    100% {
      opacity: 0.3;
    }
    50% {
      opacity: 0.7;
    }
  }
  .grid-nodes {
    position: absolute;
    inset: 0;
    background-image: radial-gradient(circle, rgba(0, 180, 255, 0.15) 1px, transparent 1px);
    background-size: 50px 50px;
    background-position: 25px 25px;
  }

  .towers-bg {
    position: absolute;
    inset: 0;
    display: flex;
    justify-content: space-around;
    align-items: flex-end;
    padding: 0 5%;
    opacity: 0.08;
    pointer-events: none;
  }
  .tower {
    height: 55%;
    width: auto;
  }
  .power-lines {
    position: absolute;
    bottom: 35%;
    left: 0;
    right: 0;
    height: 2px;
    pointer-events: none;
    z-index: 1;
    i {
      position: absolute;
      width: 100%;
      height: 1px;
      background: linear-gradient(
        90deg,
        transparent 0%,
        rgba(0, 180, 255, 0.06) 10%,
        rgba(0, 180, 255, 0.1) 50%,
        rgba(0, 180, 255, 0.06) 90%,
        transparent 100%
      );
    }
    i:nth-child(1) {
      bottom: 0;
    }
    i:nth-child(2) {
      bottom: 8px;
    }
    i:nth-child(3) {
      bottom: 16px;
    }
  }

  .circuit-layer {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 1;
  }
  .c-node {
    position: absolute;
    width: 6px;
    height: 6px;
    background: rgba(0, 180, 255, 0.2);
    border: 1px solid rgba(0, 200, 255, 0.3);
    border-radius: 50%;
    &::after {
      content: "";
      position: absolute;
      inset: -2px;
      border-radius: 50%;
      border: 1px solid rgba(0, 200, 255, 0.15);
      animation: nodePulse 3s ease-in-out infinite;
    }
  }
  .c-node:nth-child(1) {
    top: 18%;
    left: 12%;
  }
  .c-node:nth-child(2) {
    top: 18%;
    left: 40%;
    animation-delay: 0.5s;
  }
  .c-node:nth-child(3) {
    top: 25%;
    left: 26%;
    animation-delay: 1s;
  }
  .c-node:nth-child(4) {
    top: 60%;
    left: 8%;
    animation-delay: 1.5s;
  }
  .c-node:nth-child(5) {
    top: 55%;
    left: 85%;
    animation-delay: 0.3s;
  }
  .c-node:nth-child(6) {
    top: 15%;
    left: 78%;
    animation-delay: 0.8s;
  }
  .c-node:nth-child(7) {
    top: 45%;
    left: 55%;
    animation-delay: 1.2s;
  }
  .c-node:nth-child(8) {
    top: 70%;
    left: 35%;
    animation-delay: 2s;
  }
  @keyframes nodePulse {
    0%,
    100% {
      transform: scale(1);
      opacity: 0.6;
    }
    50% {
      transform: scale(2);
      opacity: 0;
    }
  }
  .c-trace {
    position: absolute;
    background: rgba(0, 180, 255, 0.04);
  }
  .c-trace.h {
    height: 1px;
    animation: traceH 4s linear infinite;
  }
  .c-trace.v {
    width: 1px;
    animation: traceV 4s linear infinite;
  }
  @keyframes traceH {
    0% {
      background: linear-gradient(90deg, transparent, rgba(0, 180, 255, 0.02), transparent);
    }
    50% {
      background: linear-gradient(90deg, transparent, rgba(0, 200, 255, 0.08), transparent);
    }
    100% {
      background: linear-gradient(90deg, transparent, rgba(0, 180, 255, 0.02), transparent);
    }
  }
  @keyframes traceV {
    0% {
      background: linear-gradient(180deg, transparent, rgba(0, 180, 255, 0.02), transparent);
    }
    50% {
      background: linear-gradient(180deg, transparent, rgba(0, 200, 255, 0.08), transparent);
    }
    100% {
      background: linear-gradient(180deg, transparent, rgba(0, 180, 255, 0.02), transparent);
    }
  }

  .particles {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 2;
  }
  .p {
    position: absolute;
    width: 2px;
    height: 2px;
    background: rgba(100, 200, 255, 0.5);
    border-radius: 50%;
    box-shadow: 0 0 4px rgba(0, 180, 255, 0.6);
    animation: floatP 15s infinite ease-in-out;
  }
  @keyframes floatP {
    0%,
    100% {
      transform: translate(0, 0) scale(1);
      opacity: 0.3;
    }
    20% {
      transform: translate(20px, -15px) scale(1.8);
      opacity: 0.9;
    }
    40% {
      transform: translate(-10px, 10px) scale(0.6);
      opacity: 0.4;
    }
    60% {
      transform: translate(15px, -5px) scale(1.4);
      opacity: 0.7;
    }
    80% {
      transform: translate(-5px, -20px) scale(0.8);
      opacity: 0.5;
    }
  }
}

/* ---- Theme Switch ---- */
.theme-switch {
  position: fixed;
  top: 5%;
  right: 5%;
  z-index: 100;
  cursor: pointer;
}

/* ---- Card ---- */
.login-card-outer {
  width: 480px;
  max-width: 94%;
  position: relative;
  animation: cardIn 0.8s ease-out;
}
@keyframes cardIn {
  from {
    opacity: 0;
    transform: translateY(35px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
.card-ring {
  position: absolute;
  top: -2px;
  left: -2px;
  right: -2px;
  bottom: -2px;
  border-radius: 24px;
  z-index: -1;
  background: conic-gradient(
    transparent,
    rgba(0, 180, 255, 0.25),
    transparent 25%,
    rgba(0, 220, 255, 0.15) 35%,
    transparent 50%,
    rgba(0, 180, 255, 0.2) 60%,
    transparent 75%,
    rgba(0, 200, 255, 0.1) 85%,
    transparent
  );
  animation: ringRotate 8s linear infinite;
  opacity: 0.7;
  &::before {
    content: "";
    position: absolute;
    inset: 1px;
    border-radius: 22px;
    background: rgba(8, 16, 40, 0.85);
    backdrop-filter: blur(30px);
    -webkit-backdrop-filter: blur(30px);
  }
}
@keyframes ringRotate {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}
.login-card {
  position: relative;
  border-radius: 22px;
  background: $bg-card;
  backdrop-filter: blur(30px);
  -webkit-backdrop-filter: blur(30px);
  border: 1px solid rgba(0, 180, 255, 0.12);
  overflow: hidden;
  &::before {
    content: "";
    position: absolute;
    top: 0;
    left: 15%;
    right: 15%;
    height: 1px;
    background: linear-gradient(90deg, transparent, rgba(0, 200, 255, 0.3), transparent);
  }
}
.corner {
  position: absolute;
  z-index: 2;
  width: 28px;
  height: 28px;
  border-color: rgba(0, 180, 255, 0.15);
  border-style: solid;
  border-width: 0;
}
.corner.tl {
  top: 12px;
  left: 12px;
  border-top-width: 1px;
  border-left-width: 1px;
}
.corner.tr {
  top: 12px;
  right: 12px;
  border-top-width: 1px;
  border-right-width: 1px;
}
.corner.bl {
  bottom: 12px;
  left: 12px;
  border-bottom-width: 1px;
  border-left-width: 1px;
}
.corner.br {
  bottom: 12px;
  right: 12px;
  border-bottom-width: 1px;
  border-right-width: 1px;
}

/* ---- Branding ---- */
.branding {
  padding: 30px 36px 14px;
  text-align: center;
}
.brand-company {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.3);
  letter-spacing: 6px;
  text-transform: uppercase;
  margin-bottom: 6px;
  font-weight: 400;
}
.brand-main {
  display: flex;
  align-items: center;
  justify-content: center;
}
.brand-knd {
  font-size: 52px;
  font-weight: 800;
  letter-spacing: 4px;
  background: linear-gradient(135deg, #0088ee 0%, $ec 40%, $eb 70%, #0088ee 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  filter: drop-shadow(0 0 25px rgba(0, 160, 255, 0.25));
}
.brand-bolt {
  display: inline-flex;
  align-items: center;
  margin: 0 5px;
  font-size: 32px;
  color: $eg;
  filter: drop-shadow(0 0 10px rgba(255, 215, 0, 0.5));
  animation: boltPulse 2s ease-in-out infinite;
}
@keyframes boltPulse {
  0%,
  100% {
    transform: scale(1);
    filter: drop-shadow(0 0 10px rgba(255, 215, 0, 0.5));
  }
  50% {
    transform: scale(1.15) rotate(2deg);
    filter: drop-shadow(0 0 25px rgba(255, 215, 0, 0.8));
  }
}
.brand-pskx {
  font-size: 52px;
  font-weight: 800;
  letter-spacing: 8px;
  color: #e8edf5;
  text-shadow: 0 0 20px rgba(0, 160, 255, 0.15);
}
.brand-divider {
  width: 70px;
  height: 2px;
  margin: 14px auto 0;
  background: linear-gradient(90deg, transparent, rgba(0, 180, 255, 0.4), transparent);
  position: relative;
  overflow: hidden;
  &::after {
    content: "";
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, $ec, transparent);
    animation: dividerScan 3s ease-in-out infinite;
  }
}
@keyframes dividerScan {
  0% {
    left: -100%;
  }
  100% {
    left: 200%;
  }
}
.brand-subtitle {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.25);
  letter-spacing: 5px;
  margin-top: 10px;
  font-weight: 300;
}

/* ---- Form ---- */
.form-body {
  padding: 12px 36px 28px;
}

/* ---- Mode Section ---- */
.mode-section {
  margin-bottom: 16px;
  background: rgba(0, 20, 60, 0.25);
  border-radius: 14px;
  padding: 12px 14px;
  border: 1px solid rgba(0, 180, 255, 0.08);
}
.mode-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.mode-label {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.45);
  letter-spacing: 2px;
}
.mode-hint {
  font-size: 11px;
  color: rgba(0, 180, 255, 0.65);
  &.is-test {
    color: rgba(103, 194, 58, 0.85);
  }
}
.mode-switch {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.mode-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 36px;
  border-radius: 9px;
  border: 1px solid rgba(0, 180, 255, 0.14);
  background: rgba(4, 10, 25, 0.55);
  color: rgba(208, 224, 245, 0.65);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.25s ease;
  .mode-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.2);
    transition: all 0.25s ease;
  }
  &:hover {
    border-color: rgba(0, 180, 255, 0.35);
    color: #e8f4ff;
  }
  &.active {
    border-color: #00aaff;
    background: rgba(0, 140, 255, 0.16);
    color: #ffffff;
    box-shadow: 0 0 12px rgba(0, 170, 255, 0.16);
    .mode-dot {
      background: #00ccff;
      box-shadow: 0 0 8px rgba(0, 204, 255, 0.8);
    }
  }
  &.test-btn.active {
    border-color: #67c23a;
    background: rgba(103, 194, 58, 0.15);
    box-shadow: 0 0 12px rgba(103, 194, 58, 0.18);
    .mode-dot {
      background: #67c23a;
      box-shadow: 0 0 8px rgba(103, 194, 58, 0.8);
    }
  }
}

/* ---- IP Section ---- */
.ip-section {
  margin-bottom: 24px;
  background: rgba(0, 20, 60, 0.2);
  border-radius: 14px;
  padding: 14px 16px;
  border: 1px solid rgba(0, 180, 255, 0.06);
  transition: all 0.3s;
  &:hover {
    border-color: rgba(0, 180, 255, 0.15);
  }
  &.is-virtual {
    opacity: 0.65;
    border-style: dashed;
  }
}
.ip-section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.ip-section-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.35);
  letter-spacing: 2px;
  font-weight: 400;
  svg {
    width: 14px;
    height: 14px;
    color: rgba(0, 180, 255, 0.5);
  }
}
.ip-badge {
  font-size: 9px;
  padding: 2px 10px;
  border-radius: 10px;
  letter-spacing: 1px;
  background: rgba(0, 180, 255, 0.08);
  color: rgba(0, 180, 255, 0.4);
  border: 1px solid rgba(0, 180, 255, 0.08);
  transition: all 0.3s;
  &.badge-valid {
    background: rgba(0, 204, 102, 0.1);
    color: rgba(0, 204, 102, 0.5);
    border-color: rgba(0, 204, 102, 0.15);
  }
  &.badge-invalid {
    background: rgba(255, 80, 80, 0.1);
    color: rgba(255, 80, 80, 0.5);
    border-color: rgba(255, 80, 80, 0.15);
  }
}
.ip-form-item {
  margin-bottom: 0 !important;
}
.ip-group {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0;
}
.ip-seg-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.ip-seg {
  width: 70px;
}
.ip-seg-hint {
  font-size: 9px;
  color: rgba(255, 255, 255, 0.15);
  letter-spacing: 1px;
  font-weight: 300;
  transition: color 0.3s;
  &.valid {
    color: rgba(0, 204, 102, 0.4);
  }
  &.invalid {
    color: rgba(255, 80, 80, 0.4);
  }
}
.ip-dot {
  margin: 0 6px;
  color: rgba(0, 180, 255, 0.3);
  font-weight: bold;
  font-size: 22px;
  user-select: none;
  flex-shrink: 0;
  margin-bottom: 18px;
  text-shadow: 0 0 8px rgba(0, 180, 255, 0.15);
}

/* ---- Element Plus Overrides ---- */
:deep(.el-form-item) {
  margin-bottom: 20px;
}
:deep(.el-input__wrapper) {
  background: rgba(4, 10, 25, 0.6) !important;
  border: 1px solid rgba(0, 180, 255, 0.1) !important;
  border-radius: 10px !important;
  box-shadow: none !important;
  padding: 0 14px !important;
  transition: all 0.3s ease;
}
:deep(.el-input__wrapper:hover) {
  border-color: rgba(0, 180, 255, 0.25) !important;
}
:deep(.el-input__wrapper.is-focus) {
  border-color: #0099ff !important;
  box-shadow:
    0 0 0 1px rgba(0, 160, 255, 0.15),
    0 0 24px rgba(0, 160, 255, 0.08) !important;
  background: rgba(4, 10, 25, 0.8) !important;
}
:deep(.el-input__inner) {
  color: #d0e0f5 !important;
  font-size: 14px !important;
  height: 46px !important;
  background: transparent !important;
  border: none !important;
}
:deep(.el-input__inner::placeholder) {
  color: rgba(255, 255, 255, 0.15) !important;
}
:deep(.el-input__prefix) {
  display: flex !important;
  align-items: center !important;
  margin-right: 10px !important;
}
:deep(.el-form-item__error) {
  font-size: 10px !important;
  padding-top: 4px !important;
}

/* IP segment specific */
:deep(.ip-seg .el-input__wrapper) {
  padding: 0 2px !important;
  border-radius: 8px !important;
  background: rgba(0, 10, 30, 0.6) !important;
  border: 1px solid rgba(0, 180, 255, 0.1) !important;
}
:deep(.ip-seg .el-input__wrapper.is-focus) {
  border-color: #00aaff !important;
  box-shadow:
    0 0 0 1px rgba(0, 180, 255, 0.15),
    0 0 16px rgba(0, 180, 255, 0.08) !important;
}
:deep(.ip-seg .el-input__wrapper.is-valid) {
  border-color: rgba(0, 204, 102, 0.3) !important;
  box-shadow: 0 0 0 1px rgba(0, 204, 102, 0.1) !important;
}
:deep(.ip-seg .el-input__wrapper.is-error) {
  border-color: rgba(255, 80, 80, 0.3) !important;
  box-shadow:
    0 0 0 1px rgba(255, 80, 80, 0.1),
    0 0 12px rgba(255, 80, 80, 0.05) !important;
}
:deep(.ip-seg .el-input__inner) {
  text-align: center !important;
  padding: 0 !important;
  font-size: 18px !important;
  font-weight: 700 !important;
  letter-spacing: 3px;
  font-variant-numeric: tabular-nums;
  height: 42px !important;
  color: #d0e0f5 !important;
}
:deep(.ip-seg .el-input__inner::placeholder) {
  color: rgba(255, 255, 255, 0.1) !important;
}

/* ---- Input icon ---- */
.input-icon {
  width: 18px;
  height: 18px;
  color: rgba(0, 180, 255, 0.4);
  flex-shrink: 0;
  display: block;
  transition: color 0.3s;
}
:deep(.el-input__wrapper.is-focus) .input-icon {
  color: rgba(0, 180, 255, 0.7);
}

/* ---- Login Button ---- */
.login-btn {
  width: 100%;
  height: 50px;
  margin-top: 10px;
  border: none !important;
  border-radius: 12px !important;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 5px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  background: linear-gradient(135deg, #0055aa, #0088ee, #00aaff) !important;
  color: #fff !important;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  &:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow:
      0 4px 30px rgba(0, 120, 255, 0.35),
      0 0 60px rgba(0, 120, 255, 0.15) !important;
  }
  &:active:not(:disabled) {
    transform: translateY(0);
  }
  &::before {
    content: "";
    position: absolute;
    top: -50%;
    left: -100%;
    width: 60%;
    height: 200%;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.06), transparent);
    transform: skewX(-25deg);
    animation: btnShimmer 3s ease-in-out infinite;
  }
  .btn-bolt {
    display: inline-block;
    animation: btnBolt 1.5s ease-in-out infinite;
    font-size: 17px;
  }
}
@keyframes btnShimmer {
  0% {
    left: -100%;
  }
  100% {
    left: 200%;
  }
}
@keyframes btnBolt {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.15);
  }
}

/* ---- Responsive ---- */
@media (max-width: 520px) {
  .branding {
    padding: 35px 20px 16px;
  }
  .form-body {
    padding: 12px 20px 28px;
  }
  .brand-knd {
    font-size: 36px;
    letter-spacing: 2px;
  }
  .brand-pskx {
    font-size: 20px;
    letter-spacing: 5px;
  }
  .brand-bolt {
    font-size: 24px;
  }
  .ip-section {
    padding: 12px;
  }
  .ip-seg {
    width: 58px;
  }
  :deep(.ip-seg .el-input__inner) {
    font-size: 16px !important;
  }
  .ip-dot {
    margin: 0 3px;
    font-size: 18px;
  }
}
</style>
