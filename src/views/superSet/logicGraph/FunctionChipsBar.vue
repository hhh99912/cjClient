<template>
  <div class="fn-chips-bar">
    <div class="fn-bar-head">
      <div class="fn-quick-ops">
        <button
          v-for="tok in quickTokens"
          :key="tok"
          type="button"
          class="chip-btn pin-chip"
          @click="emit('insert', tok)"
        >
          {{ tok }}
        </button>
        <button
          v-for="fn in primaryFns"
          :key="fn.name"
          type="button"
          class="chip-btn fn-chip"
          :title="`${fn.display} · ${fn.desc} | 例: ${fn.example}`"
          @click="emit('insert', fn.snippet)"
        >
          {{ fn.name }}
        </button>
      </div>
      <button type="button" class="expand-btn" @click="expanded = !expanded">
        {{ expanded ? "收起全部" : "全11函数/算符" }}
      </button>
    </div>

    <div v-if="expanded" class="fn-drawer">
      <div class="drawer-section">
        <span class="ds-label">规约函数 (11):</span>
        <div class="ds-chips">
          <button
            v-for="fn in LOGIC_FUNCTIONS"
            :key="fn.name"
            type="button"
            class="chip-btn fn-chip"
            :title="`${fn.display} · ${fn.desc} | 示例: ${fn.example}`"
            @click="emit('insert', fn.snippet)"
          >
            {{ fn.display }}
          </button>
        </div>
      </div>

      <div class="drawer-section">
        <span class="ds-label">运算符:</span>
        <div class="ds-chips">
          <button
            v-for="op in OPERATORS"
            :key="op"
            type="button"
            class="chip-btn op-chip"
            @click="emit('insert', ` ${op} `)"
          >
            {{ op }}
          </button>
        </div>
      </div>

      <div v-if="definedVarNames && definedVarNames.length > 0" class="drawer-section">
        <span class="ds-label">已有变量:</span>
        <div class="ds-chips">
          <button
            v-for="vn in definedVarNames"
            :key="vn"
            type="button"
            class="chip-btn var-chip"
            @click="emit('insert', `$${vn}`)"
          >
            ${{ vn }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue"
import { LOGIC_FUNCTIONS } from "./palette"

const props = defineProps<{
  definedVarNames?: string[]
  pinTokens?: string[]
}>()

const emit = defineEmits<{
  (e: "insert", token: string): void
}>()

const expanded = ref(false)
const OPERATORS = ["+", "-", "*", "/", "%", ">", "<", ">=", "<=", "==", "!=", "&&", "||", "!"]

const quickTokens = computed(() => props.pinTokens || [])
const primaryFns = computed(() => LOGIC_FUNCTIONS.filter((f) => ["SUM", "ABS", "MIN", "MAX", "IF"].includes(f.name)))
</script>

<style scoped lang="scss">
.fn-chips-bar {
  margin-top: 4px;
}

.fn-bar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.fn-quick-ops {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
  flex: 1;
}

.expand-btn {
  border: none;
  background: transparent;
  color: #2563eb;
  font-size: 11px;
  padding: 1px 4px;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  &:hover {
    text-decoration: underline;
  }
}

.fn-drawer {
  margin-top: 5px;
  padding: 6px 8px;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 5px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.drawer-section {
  display: flex;
  flex-direction: column;
  gap: 3px;
  .ds-label {
    font-size: 10px;
    font-weight: 600;
    color: #64748b;
  }
  .ds-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 3px;
  }
}

.chip-btn {
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #334155;
  border-radius: 3px;
  padding: 1px 5px;
  font-size: 10px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  cursor: pointer;
  &:hover {
    border-color: #2563eb;
    color: #2563eb;
    background: #eff6ff;
  }
  &.pin-chip {
    color: #0369a1;
    border-color: #bae6fd;
    background: #f0f9ff;
  }
  &.var-chip {
    color: #047857;
    border-color: #a7f3d0;
    background: #ecfdf5;
  }
  &.op-chip {
    min-width: 22px;
    text-align: center;
    font-weight: 600;
  }
}
</style>
