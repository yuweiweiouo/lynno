<template>
  <div class="dashboard-page">
    <el-alert v-if="statusMessage" :closable="false" type="success" class="status-banner">
      {{ statusMessage }}
    </el-alert>
    <el-alert v-if="errorMessage" :closable="false" type="error" class="status-banner">
      {{ errorMessage }}
    </el-alert>

    <SalesOrderForm
      v-model:form="form"
      title="銷貨單資料"
      submit-text="建立銷貨單"
      :errors="errors"
      :submitting="isSubmitting"
      :vendors="vendors"
      :invoices="vendorInvoices"
      @cancel="handleCancel"
      @submit="handleSubmit"
    />
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from "element-plus";
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";

import { listInvoices } from "@/api/modules/invoice";
import { createSalesOrder, listContracts } from "@/api/modules/vip";
import { useVendorStore } from "@/stores/vendor";
import type { InvoiceRecord } from "@/typings/business/invoice";
import type { SalesOrderFormErrors, SalesOrderFormState } from "@/typings/business/vip";
import type { VendorRecord } from "@/typings/business/vendor";
import { formatRecordErrorMessage } from "@/utils/business/invoice";
import {
  buildSalesOrderPayload,
  createDefaultSalesOrderErrors,
  createDefaultSalesOrderForm,
  filterVipVendors,
  hasSalesOrderErrors,
  resolveVendorInvoices,
  validateSalesOrderForm
} from "@/utils/business/vip";
import SalesOrderForm from "../components/SalesOrderForm.vue";

const route = useRoute();
const router = useRouter();
const vendorStore = useVendorStore();

const form = ref<SalesOrderFormState>(createDefaultSalesOrderForm());
const errors = ref<SalesOrderFormErrors>(createDefaultSalesOrderErrors());
const vendors = ref<VendorRecord[]>([]);
const invoices = ref<InvoiceRecord[]>([]);
const isSubmitting = ref(false);
const statusMessage = ref("");
const errorMessage = ref("");

const vendorInvoices = computed(() => (form.value.vendorId ? resolveVendorInvoices(invoices.value, form.value.vendorId) : []));

function applyVendor(vendor?: VendorRecord) {
  if (!vendor) {
    return;
  }

  form.value = {
    ...form.value,
    vendor: vendor.name,
    vendorId: vendor.id,
    invoiceIds: []
  };
}

async function loadData() {
  try {
    const [vendorRecords, contractRecords, invoiceRecords] = await Promise.all([
      vendorStore.fetchVendors("name", true),
      listContracts(),
      listInvoices()
    ]);
    vendors.value = filterVipVendors(vendorRecords, contractRecords);
    invoices.value = invoiceRecords;

    const queryVendorId = typeof route.query.vendorId === "string" ? route.query.vendorId : "";
    applyVendor(vendors.value.find((vendor) => vendor.id === queryVendorId) ?? vendors.value[0]);
  } catch (error) {
    vendors.value = [];
    invoices.value = [];
    errorMessage.value = formatRecordErrorMessage(error);
  }
}

async function handleSubmit() {
  statusMessage.value = "";
  errorMessage.value = "";
  errors.value = validateSalesOrderForm(form.value);

  if (hasSalesOrderErrors(errors.value)) {
    return;
  }

  isSubmitting.value = true;

  try {
    const record = await createSalesOrder(buildSalesOrderPayload(form.value));
    statusMessage.value = `銷貨單建立成功：${record.id}`;
    ElMessage.success(statusMessage.value);

    const selectedVendor = vendors.value.find((vendor) => vendor.id === form.value.vendorId);
    form.value = createDefaultSalesOrderForm();
    errors.value = createDefaultSalesOrderErrors();
    applyVendor(selectedVendor);
  } catch (error) {
    errorMessage.value = formatRecordErrorMessage(error);
    ElMessage.error(errorMessage.value);
  } finally {
    isSubmitting.value = false;
  }
}

function handleCancel() {
  router.push({ path: "/vip-vendors", query: route.query });
}

onMounted(loadData);
</script>
