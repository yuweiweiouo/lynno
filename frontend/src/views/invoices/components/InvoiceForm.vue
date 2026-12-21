<template>
  <div class="card content-box invoice-form-card">
    <div class="panel-card__header invoice-form-card__header">
      <span>{{ title }}</span>
    </div>
    <el-form label-position="top" class="geeker-form" @submit.prevent="$emit('submit')">
      <div class="form-grid geeker-form-grid">
        <el-form-item label="廠商" required :error="errors.vendor">
          <el-autocomplete
            :model-value="form.vendor"
            :fetch-suggestions="queryVendorSuggestions"
            value-key="name"
            placeholder="輸入廠商名稱"
            clearable
            @select="handleVendorSelect"
            @update:model-value="handleVendorInput"
          />
        </el-form-item>

        <el-form-item label="發票號碼" required :error="errors.invoiceNumber">
          <el-input :model-value="form.invoiceNumber" placeholder="XY-12345678" clearable @update:model-value="handleInvoiceNumberInput" />
        </el-form-item>

        <el-form-item label="金額">
          <el-input :model-value="form.price" clearable inputmode="numeric" @update:model-value="updateField('price', $event)" />
        </el-form-item>

        <el-form-item label="開立日期" required :error="errors.invoicedAt">
          <el-date-picker
            :model-value="form.invoicedAt || null"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="選擇開立日期"
            @update:model-value="updateField('invoicedAt', $event ?? '')"
          />
        </el-form-item>

        <el-form-item label="付款日期" required :error="errors.paidAt">
          <el-date-picker
            :model-value="form.paidAt || null"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="選擇付款日期"
            @update:model-value="updateField('paidAt', $event ?? '')"
          />
        </el-form-item>

        <el-form-item label="備註" :error="errors.memo" class="invoice-form-card__memo">
          <el-input
            :model-value="form.memo"
            type="textarea"
            :rows="4"
            maxlength="500"
            show-word-limit
            placeholder="輸入備註內容"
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
import type { InvoiceFormErrors, InvoiceFormState } from "@/typings/business/invoice";
import type { VendorRecord } from "@/typings/business/vendor";
import { filterVendorOptions, sanitizeInvoiceNumber } from "@/utils/business/invoice";

const props = defineProps<{
  title: string;
  submitText: string;
  form: InvoiceFormState;
  errors: InvoiceFormErrors;
  submitting: boolean;
  vendors: VendorRecord[];
}>();

const emit = defineEmits<{
  "update:form": [value: InvoiceFormState];
  cancel: [];
  submit: [];
}>();

function emitFormUpdate(patch: Partial<InvoiceFormState>): void {
  emit("update:form", {
    ...props.form,
    ...patch
  });
}

function updateField<Key extends keyof InvoiceFormState>(field: Key, value: InvoiceFormState[Key]): void {
  emitFormUpdate({ [field]: value } as Pick<InvoiceFormState, Key>);
}

function handleVendorInput(value: string): void {
  const selectedVendor = props.vendors.find((vendor) => vendor.id === props.form.vendorId);
  const keepSelectedVendor = selectedVendor?.name === value;

  emitFormUpdate({
    vendor: value,
    vendorId: keepSelectedVendor ? props.form.vendorId : ""
  });
}

function handleInvoiceNumberInput(value: string): void {
  updateField("invoiceNumber", sanitizeInvoiceNumber(value));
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
