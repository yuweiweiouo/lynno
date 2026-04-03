<template>
  <el-dialog
    :model-value="modelValue"
    :title="mode === 'create' ? '新增廠商' : '編輯廠商'"
    width="420px"
    @close="$emit('close')"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <el-form label-position="top" @submit.prevent="$emit('submit')">
      <el-form-item label="廠商名稱" :error="errorMessage">
        <el-input :model-value="name" clearable @update:model-value="$emit('update:name', $event)" />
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
  submitting: boolean;
  errorMessage: string;
}>();

defineEmits<{
  "update:modelValue": [value: boolean];
  "update:name": [value: string];
  close: [];
  submit: [];
}>();
</script>
