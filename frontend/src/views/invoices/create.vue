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
      title="發票資料"
      submit-text="建立發票"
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

import { createInvoice } from "@/api/modules/invoice";
import { useVendorStore } from "@/stores/vendor";
import type { InvoiceFormErrors, InvoiceFormState } from "@/typings/business/invoice";
import type { VendorRecord } from "@/typings/business/vendor";
import {
  buildInvoicePayload,
  createInvoiceFormState,
  extractInvoiceFormErrors,
  formatRecordErrorMessage,
  hasInvoiceFormErrors,
  resetInvoiceFormState,
  validateInvoiceForm
} from "@/utils/business/invoice";
import InvoiceForm from "./components/InvoiceForm.vue";

const initialState = createInvoiceFormState();

const form = ref<InvoiceFormState>(initialState.form);
const errors = ref<InvoiceFormErrors>(initialState.errors);
const vendors = ref<VendorRecord[]>([]);
const isSubmitting = ref(false);
const statusMessage = ref("");
const errorMessage = ref("");
const route = useRoute();
const router = useRouter();
const vendorStore = useVendorStore();

async function loadVendorList() {
  try {
    vendors.value = await vendorStore.fetchVendors("name");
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
    const record = await createInvoice(buildInvoicePayload(form.value));
    statusMessage.value = `建立成功：${record.id}`;
    ElMessage.success(statusMessage.value);

    const resetState = resetInvoiceFormState();
    form.value = resetState.form;
    errors.value = resetState.errors;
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

onMounted(loadVendorList);
</script>
