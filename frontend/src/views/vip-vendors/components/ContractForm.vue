<template>
  <div class="card content-box vip-form-card">
    <div class="panel-card__header vip-form-card__header">
      <span>{{ title }}</span>
    </div>

    <el-form label-position="top" class="geeker-form" @submit.prevent="$emit('submit')">
      <div class="form-grid geeker-form-grid">
        <el-form-item label="廠商" required :error="errors.vendor">
          <el-autocomplete
            :model-value="form.vendor"
            :fetch-suggestions="queryVendorSuggestions"
            value-key="name"
            placeholder="輸入 VIP 合約廠商名稱"
            clearable
            @select="handleVendorSelect"
            @update:model-value="handleVendorInput"
          />
        </el-form-item>

        <el-form-item label="合約金額" required :error="errors.amount">
          <el-input-number
            :model-value="form.amount"
            :min="0"
            :precision="0"
            :controls="false"
            placeholder="輸入合約金額"
            @update:model-value="updateField('amount', $event ?? null)"
          />
        </el-form-item>

        <el-form-item label="生效日">
          <el-date-picker
            :model-value="form.startedAt || null"
            type="date"
            value-format="YYYY-MM-DD"
            clearable
            placeholder="不限制生效日"
            @update:model-value="updateField('startedAt', $event ?? '')"
          />
        </el-form-item>
      </div>

      <div class="form-actions geeker-form-actions">
        <el-button @click="$emit('cancel')">取消</el-button>
        <el-button type="primary" :loading="submitting" native-type="submit">{{ submitText }}</el-button>
      </div>
    </el-form>
  </div>
</template>

<script setup lang="ts">
import type { ContractFormErrors, ContractFormState } from "@/typings/business/vip";
import type { VendorRecord } from "@/typings/business/vendor";
import { filterVendorOptions } from "@/utils/business/invoice";

const props = defineProps<{
  title: string;
  submitText: string;
  form: ContractFormState;
  errors: ContractFormErrors;
  submitting: boolean;
  vendors: VendorRecord[];
}>();

const emit = defineEmits<{
  "update:form": [value: ContractFormState];
  cancel: [];
  submit: [];
}>();

function updateField<Key extends keyof ContractFormState>(field: Key, value: ContractFormState[Key]) {
  emit("update:form", {
    ...props.form,
    [field]: value
  });
}

function handleVendorInput(value: string) {
  const selectedVendor = props.vendors.find((vendor) => vendor.id === props.form.vendorId);

  emit("update:form", {
    ...props.form,
    vendor: value,
    vendorId: selectedVendor?.name === value ? props.form.vendorId : ""
  });
}

function handleVendorSelect(vendor: VendorRecord) {
  emit("update:form", {
    ...props.form,
    vendor: vendor.name,
    vendorId: vendor.id
  });
}

function queryVendorSuggestions(keyword: string, callback: (vendors: VendorRecord[]) => void) {
  callback(filterVendorOptions(props.vendors, keyword));
}
</script>

<style scoped>
.vip-form-card__header {
  margin-bottom: 20px;
}

.vip-form-card :deep(.el-input-number),
.vip-form-card :deep(.el-date-editor),
.vip-form-card :deep(.el-autocomplete) {
  width: 100%;
}

.vip-form-card :deep(.el-input-number .el-input__inner) {
  text-align: left;
}
</style>
