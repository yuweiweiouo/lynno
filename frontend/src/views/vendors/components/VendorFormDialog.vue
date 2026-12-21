<template>
  <el-dialog
    :model-value="modelValue"
    :title="mode === 'create' ? '新增廠商' : '編輯廠商'"
    width="420px"
    @close="$emit('close')"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <el-form label-position="top" @submit.prevent="$emit('submit')">
      <el-form-item label="廠商名稱" required :error="errorMessage">
        <el-input :model-value="name" clearable @update:model-value="$emit('update:name', $event)" />
      </el-form-item>

      <el-form-item label="VIP 合約廠商">
        <el-switch
          :model-value="isVip"
          inline-prompt
          active-text="是"
          inactive-text="否"
          @update:model-value="$emit('update:isVip', $event)"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="$emit('close')">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="$emit('submit')">
          {{ mode === "create" ? "建立" : "儲存" }}
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
defineProps<{
  modelValue: boolean;
  mode: "create" | "update";
  name: string;
  isVip: boolean;
  submitting: boolean;
  errorMessage: string;
}>();

defineEmits<{
  "update:modelValue": [value: boolean];
  "update:name": [value: string];
  "update:isVip": [value: boolean];
  close: [];
  submit: [];
}>();
</script>
