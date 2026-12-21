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

        <el-form-item label="付款方式" required :error="errors.type">
          <el-radio-group :model-value="form.type" @update:model-value="handleTypeChange">
            <el-radio v-for="option in PAYMENT_TYPE_OPTIONS" :key="option" :value="option">
              {{ option }}
            </el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item v-if="form.type === '支票'" label="支票號碼">
          <el-input :model-value="form.chequeNumber" clearable @update:model-value="updateField('chequeNumber', $event)" />
        </el-form-item>

        <el-form-item label="金額" required :error="errors.amount">
          <el-input-number
            :model-value="form.amount"
            :min="0"
            :precision="0"
            :controls="false"
            placeholder="輸入金額"
            @update:model-value="updateField('amount', $event ?? null)"
          />
        </el-form-item>

        <el-form-item label="到期日">
          <el-date-picker
            :model-value="form.depositedAt || null"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="選擇到期日"
            @update:model-value="updateField('depositedAt', $event ?? '')"
          />
        </el-form-item>

        <el-form-item label="入帳日">
          <el-date-picker
            :model-value="form.postedAt || null"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="選擇入帳日"
            @update:model-value="updateField('postedAt', $event ?? '')"
          />
        </el-form-item>

        <el-form-item label="登記日">
          <el-date-picker
            :model-value="form.registeredAt || null"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="選擇登記日"
            @update:model-value="updateField('registeredAt', $event ?? '')"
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
import type { ChequeFormErrors, ChequeFormState, PaymentType } from "@/typings/business/vip";
import type { VendorRecord } from "@/typings/business/vendor";
import { filterVendorOptions } from "@/utils/business/invoice";
import { PAYMENT_TYPE_OPTIONS } from "@/utils/business/vip";

const props = defineProps<{
  title: string;
  submitText: string;
  form: ChequeFormState;
  errors: ChequeFormErrors;
  submitting: boolean;
  vendors: VendorRecord[];
}>();

const emit = defineEmits<{
  "update:form": [value: ChequeFormState];
  cancel: [];
  submit: [];
}>();

function updateField<Key extends keyof ChequeFormState>(field: Key, value: ChequeFormState[Key]) {
  emit("update:form", {
    ...props.form,
    [field]: value
  });
}

function handleTypeChange(value: string | number | boolean | undefined) {
  const nextType = (typeof value === "string" ? value : "") as PaymentType | "";
  emit("update:form", {
    ...props.form,
    type: nextType,
    chequeNumber: nextType === "支票" ? props.form.chequeNumber : ""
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
