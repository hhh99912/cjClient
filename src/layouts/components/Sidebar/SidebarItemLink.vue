<script lang="ts" setup>
import { isExternal } from "@/utils/validate"
import { preloadRoute } from "@/router"

interface Props {
  to: string
}

const props = defineProps<Props>()

const handlePrefetch = () => {
  if (!isExternal(props.to)) {
    preloadRoute(props.to)
  }
}
</script>

<template>
  <a v-if="isExternal(props.to)" :href="props.to" target="_blank" rel="noopener">
    <slot />
  </a>
  <router-link v-else :to="props.to" @mouseenter="handlePrefetch" @focus="handlePrefetch">
    <slot />
  </router-link>
</template>
