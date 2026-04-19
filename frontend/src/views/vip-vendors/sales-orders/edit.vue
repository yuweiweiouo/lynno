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
      title="編輯銷貨單"
      submit-text="儲存銷貨單"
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
import { getSalesOrder, listContracts, updateSalesOrder } from "@/api/modules/vip";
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

async function loadData(): Promise<void> {
  const salesOrderId = typeof route.params.id === "string" ? route.params.id : "";

  try {
    const [vendorRecords, contractRecords, invoiceRecords, salesOrder] = await Promise.all([
      vendorStore.fetchVendors("name", true),
      listContracts(),
      listInvoices(),
      getSalesOrder(salesOrderId)
    ]);
    vendors.value = filterVipVendors(vendorRecords, contractRecords);
    invoices.value = invoiceRecords;

    const vendor = vendors.value.find((item) => item.id === salesOrder.vendor);
    form.value = {
      vendor: vendor?.name ?? "",
      vendorId: salesOrder.vendor,
      salesOrderNumber: salesOrder.salesOrderNumber ?? "",
      amount: salesOrder.amount ?? null,
      soldAt: salesOrder.soldAt?.slice(0, 10) ?? "",
      memo: salesOrder.memo ?? "",
      invoiceIds: salesOrder.invoices ?? []
    };
  } catch (error) {
    vendors.value = [];
    invoices.value = [];
    errorMessage.value = formatRecordErrorMessage(error);
  }
}

async function handleSubmit(): Promise<void> {
  const salesOrderId = typeof route.params.id === "string" ? route.params.id : "";

  statusMessage.value = "";
  errorMessage.value = "";
  errors.value = validateSalesOrderForm(form.value);

  if (hasSalesOrderErrors(errors.value)) {
    return;
  }

  isSubmitting.value = true;

  try {
    const record = await updateSalesOrder(salesOrderId, buildSalesOrderPayload(form.value));
    statusMessage.value = `銷貨單更新成功：${record.id}`;
    ElMessage.success(statusMessage.value);
  } catch (error) {
    errorMessage.value = formatRecordErrorMessage(error);
    ElMessage.error(errorMessage.value);
  } finally {
    isSubmitting.value = false;
  }
}

function handleCancel(): void {
  router.push({ path: "/vip-vendors", query: route.query });
}

onMounted(loadData);
</script>
