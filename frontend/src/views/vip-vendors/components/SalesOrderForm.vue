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

        <el-form-item label="銷貨單號" required :error="errors.salesOrderNumber">
          <el-input
            :model-value="form.salesOrderNumber"
            clearable
            placeholder="BM-20250101-00001"
            @update:model-value="updateField('salesOrderNumber', $event)"
          />
        </el-form-item>

        <el-form-item label="金額" required :error="errors.amount">
          <el-input-number
            :model-value="form.amount"
            :precision="0"
            :controls="false"
            placeholder="輸入金額"
            @update:model-value="updateField('amount', $event ?? null)"
          />
        </el-form-item>

        <el-form-item label="銷貨日">
          <el-date-picker
            :model-value="form.soldAt || null"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="選擇銷貨日"
            @update:model-value="updateField('soldAt', $event ?? '')"
          />
        </el-form-item>

        <el-form-item label="發票號碼">
          <el-input
            :model-value="form.invoiceNumber"
            clearable
            placeholder="輸入發票號碼"
            @update:model-value="updateField('invoiceNumber', $event)"
          />
        </el-form-item>

        <el-form-item label="備註" class="vip-form-card__memo">
          <el-input
            :model-value="form.memo"
            type="textarea"
            :rows="4"
            maxlength="500"
            show-word-limit
            @update:model-value="updateField('memo', $event)"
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
import type { SalesOrderFormErrors, SalesOrderFormState } from "@/typings/business/vip";
import type { VendorRecord } from "@/typings/business/vendor";
import { filterVendorOptions } from "@/utils/business/invoice";

const props = defineProps<{
  title: string;
  submitText: string;
  form: SalesOrderFormState;
  errors: SalesOrderFormErrors;
  submitting: boolean;
  vendors: VendorRecord[];
}>();

const emit = defineEmits<{
  "update:form": [value: SalesOrderFormState];
  cancel: [];
  submit: [];
}>();

function emitFormUpdate(patch: Partial<SalesOrderFormState>): void {
  emit("update:form", {
    ...props.form,
    ...patch
  });
}

function updateField<Key extends keyof SalesOrderFormState>(field: Key, value: SalesOrderFormState[Key]): void {
  emitFormUpdate({ [field]: value } as Pick<SalesOrderFormState, Key>);
}

function handleVendorInput(value: string): void {
  const selectedVendor = props.vendors.find((vendor) => vendor.id === props.form.vendorId);
  const keepSelectedVendor = selectedVendor?.name === value;

  emitFormUpdate({
    vendor: value,
    vendorId: keepSelectedVendor ? props.form.vendorId : ""
  });
}

function handleVendorSelect(vendor: VendorRecord): void {
  emitFormUpdate({
    vendor: vendor.name,
    vendorId: vendor.id
  });
}

function queryVendorSuggestions(keyword: string, callback: (vendors: VendorRecord[]) => void): void {
  callback(filterVendorOptions(props.vendors, keyword));
}
</script>

<style scoped>
.vip-form-card__header {
  margin-bottom: 20px;
}

.vip-form-card__memo :deep(.el-textarea),
.vip-form-card :deep(.el-input-number),
.vip-form-card :deep(.el-date-editor),
.vip-form-card :deep(.el-autocomplete) {
  width: 100%;
}

.vip-form-card :deep(.el-input-number .el-input__inner) {
  text-align: left;
}
</style>
