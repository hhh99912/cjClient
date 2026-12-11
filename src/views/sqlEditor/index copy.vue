<script lang="ts" setup>
import { getAllChannelFromDB, getAllChanTypeFromDB, getAllProtocolFromDB, getAllDeviceFromDB } from "@/api/pskxDB"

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
