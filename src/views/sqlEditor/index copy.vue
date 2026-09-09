<script lang="ts" setup>
import { reactive, ref } from "vue"
import { useRouter } from "vue-router"
import { useUserStore } from "@/store/modules/user"
import { type FormInstance, type FormRules } from "element-plus"
import { User, Lock, Key, Picture, Loading } from "@element-plus/icons-vue"
import { getAllChannelFromDB, getAllChanTypeFromDB, getAllProtocolFromDB, getAllDeviceFromDB } from "@/api/pskxDB"

const router = useRouter()

/** 登录逻辑 */
const InitPskxDbInfo = async () => {
  let res = await getAllChannelFromDB()
  console.log(JSON.stringify(res))

  res = await getAllChanTypeFromDB()
  console.log(JSON.stringify(res))
  res = await getAllProtocolFromDB()
  console.log(JSON.stringify(res))

  res = await getAllDeviceFromDB()
  console.log(JSON.stringify(res))
}

/** 初始化验证码 */
InitPskxDbInfo()
</script>

<template>
  <div>hello</div>
</template>
