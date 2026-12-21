<template>
  <div class="dashboard-page">
    <el-alert v-if="statusMessage" :closable="false" type="success" class="status-banner">
      {{ statusMessage }}
    </el-alert>
    <el-alert v-if="errorMessage" :closable="false" type="error" class="status-banner">
      {{ errorMessage }}
    </el-alert>

    <ChequeForm
      v-model:form="form"
      title="付款資料"
      submit-text="建立付款"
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

import { createCheque, listContracts } from "@/api/modules/vip";
import { useVendorStore } from "@/stores/vendor";
import type { ChequeFormErrors, ChequeFormState } from "@/typings/business/vip";
import type { VendorRecord } from "@/typings/business/vendor";
import { formatRecordErrorMessage } from "@/utils/business/invoice";
import {
  buildChequePayload,
  createDefaultChequeErrors,
  createDefaultChequeForm,
  filterVipVendors,
  hasChequeErrors,
  validateChequeForm
} from "@/utils/business/vip";
import ChequeForm from "../components/ChequeForm.vue";

const route = useRoute();
const router = useRouter();
const vendorStore = useVendorStore();

const form = ref<ChequeFormState>(createDefaultChequeForm());
const errors = ref<ChequeFormErrors>(createDefaultChequeErrors());
const vendors = ref<VendorRecord[]>([]);
const isSubmitting = ref(false);
const statusMessage = ref("");
const errorMessage = ref("");

function applyVendor(vendor?: VendorRecord) {
  if (!vendor) {
    return;
  }

  form.value = {
    ...form.value,
    vendor: vendor.name,
    vendorId: vendor.id
  };
}

async function loadVendorList() {
  try {
    const [records, contractRecords] = await Promise.all([vendorStore.fetchVendors("name", true), listContracts()]);
    vendors.value = filterVipVendors(records, contractRecords);

    const queryVendorId = typeof route.query.vendorId === "string" ? route.query.vendorId : "";
    applyVendor(vendors.value.find((vendor) => vendor.id === queryVendorId) ?? vendors.value[0]);
  } catch (error) {
    vendors.value = [];
    errorMessage.value = formatRecordErrorMessage(error);
  }
}

async function handleSubmit() {
  statusMessage.value = "";
  errorMessage.value = "";
  errors.value = validateChequeForm(form.value);

  if (hasChequeErrors(errors.value)) {
    return;
  }

  isSubmitting.value = true;

  try {
    const record = await createCheque(buildChequePayload(form.value));
    statusMessage.value = `付款建立成功：${record.id}`;
    ElMessage.success(statusMessage.value);

    const selectedVendor = vendors.value.find((vendor) => vendor.id === form.value.vendorId);
    form.value = createDefaultChequeForm();
    errors.value = createDefaultChequeErrors();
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

onMounted(loadVendorList);
</script>
