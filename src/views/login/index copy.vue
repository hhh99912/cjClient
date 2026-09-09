<script lang="ts" setup>
import { reactive, ref, onMounted } from "vue"
import { useRouter } from "vue-router"
import { useUserStore } from "@/store/modules/user"
import { type FormInstance, type FormRules } from "element-plus"
import { User, Lock } from "@element-plus/icons-vue"
import ThemeSwitch from "@/components/ThemeSwitch/index.vue"
import Owl from "./components/Owl.vue"
import { useFocus } from "./hooks/useFocus"
import { setServerIp, getServerIp } from "@/api/config"

const router = useRouter()
const { isFocus, handleBlur, handleFocus } = useFocus()

/** 登录表单元素的引用 */
const loginFormRef = ref<FormInstance | null>(null)

/** 登录按钮 Loading */
const loading = ref(false)

/** 登录表单数据 */
const loginFormData = reactive({
  username: "admin",
  password: "12345678",
  ip1: "",
  ip2: "",
  ip3: "",
  ip4: ""
})

/** 登录表单校验规则 */
const loginFormRules: FormRules = {
  username: [{ required: true, message: "请输入用户名", trigger: "blur" }],
  password: [
    { required: true, message: "请输入密码", trigger: "blur" },
    { min: 8, max: 16, message: "长度在 8 到 16 个字符", trigger: "blur" }
  ],
  ip1: [
    { required: true, message: "请输入IP地址", trigger: "blur" },
    { pattern: /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/, message: "请输入有效的IP段", trigger: "blur" }
  ],
  ip2: [
    { required: true, message: "请输入IP地址", trigger: "blur" },
    { pattern: /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/, message: "请输入有效的IP段", trigger: "blur" }
  ],
  ip3: [
    { required: true, message: "请输入IP地址", trigger: "blur" },
    { pattern: /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/, message: "请输入有效的IP段", trigger: "blur" }
  ],
  ip4: [
    { required: true, message: "请输入IP地址", trigger: "blur" },
    { pattern: /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/, message: "请输入有效的IP段", trigger: "blur" }
  ]
}

/** IP地址自动跳转 */
const handleIpInput = (index: number, event: any) => {
  const value = event.target.value
  if (value && value.length === 3) {
    const nextInput = document.querySelector(`#ip${index + 1}`) as HTMLInputElement
    if (nextInput) {
      nextInput.focus()
    }
  }
}

/** 处理IP粘贴 */
const handleIpPaste = (event: any) => {
  const pasteData = event.clipboardData.getData("text")
  const ipMatch = pasteData.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (ipMatch) {
    event.preventDefault()
    loginFormData.ip1 = ipMatch[1]
    loginFormData.ip2 = ipMatch[2]
    loginFormData.ip3 = ipMatch[3]
    loginFormData.ip4 = ipMatch[4]
  }
}

/** 登录逻辑 */
const handleLogin = () => {
  loginFormRef.value?.validate((valid: boolean, fields) => {
    if (valid) {
      // 构建完整的IP地址
      const fullIp = `${loginFormData.ip1}.${loginFormData.ip2}.${loginFormData.ip3}.${loginFormData.ip4}`

      // 保存IP地址到localStorage
      setServerIp(fullIp)

      loading.value = true
      useUserStore()
        .login({
          username: loginFormData.username,
          password: loginFormData.password
        })
        .then(() => {
          router.push({ path: "/" })
        })
        .catch(() => {
          loginFormData.password = ""
        })
        .finally(() => {
          loading.value = false
        })
    } else {
      console.error("表单校验不通过", fields)
    }
  })
}

/** 加载保存的IP地址 */
onMounted(() => {
  const savedIp = getServerIp()
  if (savedIp) {
    const parts = savedIp.split(".")
    if (parts.length === 4) {
      loginFormData.ip1 = parts[0]
      loginFormData.ip2 = parts[1]
      loginFormData.ip3 = parts[2]
      loginFormData.ip4 = parts[3]
    }
  }
})
</script>

<template>
  <div class="login-container">
    <ThemeSwitch class="theme-switch" />
    <Owl :close-eyes="isFocus" />
    <div class="login-card">
      <div class="title">
        <img src="@/assets/layouts/logo-text-2.png" />
      </div>
      <div class="content">
        <el-form ref="loginFormRef" :model="loginFormData" :rules="loginFormRules" @keyup.enter="handleLogin">
          <!-- IP地址输入 -->
          <el-form-item prop="ip1" class="ip-form-item">
            <div class="ip-input-group" @paste="handleIpPaste">
              <el-input
                v-model.trim="loginFormData.ip1"
                placeholder="0"
                maxlength="3"
                class="ip-segment"
                id="ip1"
                @input="handleIpInput(1, $event)"
              />
              <span class="ip-dot">.</span>
              <el-input
                v-model.trim="loginFormData.ip2"
                placeholder="0"
                maxlength="3"
                class="ip-segment"
                id="ip2"
                @input="handleIpInput(2, $event)"
              />
              <span class="ip-dot">.</span>
              <el-input
                v-model.trim="loginFormData.ip3"
                placeholder="0"
                maxlength="3"
                class="ip-segment"
                id="ip3"
                @input="handleIpInput(3, $event)"
              />
              <span class="ip-dot">.</span>
              <el-input
                v-model.trim="loginFormData.ip4"
                placeholder="0"
                maxlength="3"
                class="ip-segment"
                id="ip4"
                @input="handleIpInput(4, $event)"
              />
            </div>
          </el-form-item>

          <el-form-item prop="username">
            <el-input
              v-model.trim="loginFormData.username"
              placeholder="用户名"
              type="text"
              tabindex="1"
              :prefix-icon="User"
              size="large"
            />
          </el-form-item>
          <el-form-item prop="password">
            <el-input
              v-model.trim="loginFormData.password"
              placeholder="密码"
              type="password"
              tabindex="2"
              :prefix-icon="Lock"
              size="large"
              show-password
              @blur="handleBlur"
              @focus="handleFocus"
            />
          </el-form-item>
          <el-button :loading="loading" type="primary" size="large" @click.prevent="handleLogin">登 录</el-button>
        </el-form>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.login-container {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  width: 100%;
  min-height: 100%;
  .theme-switch {
    position: fixed;
    top: 5%;
    right: 5%;
    cursor: pointer;
  }
  .login-card {
    width: 480px;
    max-width: 90%;
    border-radius: 20px;
    box-shadow: 0 0 10px #dcdfe6;
    background-color: var(--el-bg-color);
    overflow: hidden;
    .title {
      display: flex;
      justify-content: center;
      align-items: center;
      height: 150px;
      img {
        height: 100%;
      }
    }
    .content {
      padding: 20px 50px 50px 50px;

      .ip-form-item {
        margin-bottom: 22px;

        :deep(.el-form-item__label) {
          width: 100px !important;
          justify-content: flex-start;
        }

        .ip-input-group {
          display: flex;
          align-items: center;
          gap: 0;
          width: 100%;

          .ip-segment {
            width: 60px;
            flex-shrink: 0;

            :deep(.el-input__inner) {
              text-align: center;
              padding: 0 5px;
            }

            :deep(.el-input) {
              --el-input-height: 40px;
            }
          }

          .ip-dot {
            margin: 0 4px;
            color: var(--el-text-color-regular);
            font-weight: bold;
            font-size: 16px;
            user-select: none;
            flex-shrink: 0;
          }

          .port-text {
            margin-left: 8px;
            color: var(--el-text-color-secondary);
            font-size: 14px;
            user-select: none;
            flex-shrink: 0;
          }
        }
      }

      .el-button {
        width: 100%;
        margin-top: 10px;
      }
    }
  }
}
</style>
