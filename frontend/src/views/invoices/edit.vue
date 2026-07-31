<template>
  <div class="dashboard-page">
    <el-alert v-if="statusMessage" :closable="false" type="success" class="status-banner">
      {{ statusMessage }}
    </el-alert>
    <el-alert v-if="errorMessage" :closable="false" type="error" class="status-banner">
      {{ errorMessage }}
    </el-alert>

    <InvoiceForm
      v-model:form="form"
      title="編輯發票"
      submit-text="儲存發票"
      :errors="errors"
      :submitting="isSubmitting"
      :vendors="vendors"
      @cancel="handleCancel"
      @submit="handleSubmit"
    />
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from "element-plus";
import { onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";

import { getInvoice, updateInvoice } from "@/api/modules/invoice";
import { useVendorStore } from "@/stores/vendor";
import type { InvoiceFormErrors, InvoiceFormState } from "@/typings/business/invoice";
import type { VendorRecord } from "@/typings/business/vendor";
import {
  buildInvoicePayload,
  createInvoiceFormState,
  extractInvoiceFormErrors,
  formatRecordErrorMessage,
  hasInvoiceFormErrors,
  validateInvoiceForm
} from "@/utils/business/invoice";
import InvoiceForm from "./components/InvoiceForm.vue";

const route = useRoute();
const router = useRouter();
const vendorStore = useVendorStore();
const initialState = createInvoiceFormState();

const form = ref<InvoiceFormState>(initialState.form);
const errors = ref<InvoiceFormErrors>(initialState.errors);
const vendors = ref<VendorRecord[]>([]);
const isSubmitting = ref(false);
const statusMessage = ref("");
const errorMessage = ref("");

function getInvoiceId(): string {
  return typeof route.params.id === "string" ? route.params.id : "";
}

async function loadData() {
  try {
    const [vendorRecords, invoice] = await Promise.all([vendorStore.fetchVendors("name"), getInvoice(getInvoiceId())]);
    const vendor = vendorRecords.find((item) => item.id === invoice.vendor);

    vendors.value = vendorRecords;
    form.value = {
      vendor: vendor?.name ?? "",
      vendorId: invoice.vendor,
      invoiceNumber: invoice.invoiceNumber,
      price: invoice.price === undefined || invoice.price === null ? "" : String(invoice.price),
      invoicedAt: invoice.invoicedAt.slice(0, 10),
      paidAt: invoice.paidAt.slice(0, 10),
      memo: invoice.memo ?? ""
    };
  } catch (error) {
    vendors.value = [];
    errorMessage.value = formatRecordErrorMessage(error);
  }
}

async function handleSubmit() {
  statusMessage.value = "";
  errorMessage.value = "";
  errors.value = validateInvoiceForm(form.value);

  if (hasInvoiceFormErrors(errors.value)) {
    return;
  }

  isSubmitting.value = true;

  try {
    const record = await updateInvoice(getInvoiceId(), buildInvoicePayload(form.value));
    statusMessage.value = `發票更新成功：${record.id}`;
    ElMessage.success(statusMessage.value);
  } catch (error) {
    errors.value = {
      ...errors.value,
      ...extractInvoiceFormErrors(error)
    };
    errorMessage.value = formatRecordErrorMessage(error);
    ElMessage.error(errorMessage.value);
  } finally {
    isSubmitting.value = false;
  }
}

function handleCancel(): void {
  router.push({ path: "/invoices", query: route.query });
}

onMounted(loadData);
</script>
