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
      title="編輯付款"
      submit-text="儲存付款"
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

import { getCheque, listContracts, updateCheque } from "@/api/modules/vip";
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

async function loadData() {
  const chequeId = typeof route.params.id === "string" ? route.params.id : "";

  try {
    const [records, contractRecords, cheque] = await Promise.all([
      vendorStore.fetchVendors("name", true),
      listContracts(),
      getCheque(chequeId)
    ]);
    vendors.value = filterVipVendors(records, contractRecords);

    const vendor = vendors.value.find((item) => item.id === cheque.vendor);
    form.value = {
      vendor: vendor?.name ?? "",
      vendorId: cheque.vendor,
      type: cheque.type ?? "支票",
      chequeNumber: cheque.chequeNumber ?? "",
      amount: cheque.amount,
      postedAt: cheque.postedAt?.slice(0, 10) ?? "",
      registeredAt: cheque.registeredAt?.slice(0, 10) ?? "",
      depositedAt: cheque.depositedAt?.slice(0, 10) ?? "",
      memo: cheque.memo ?? ""
    };
  } catch (error) {
    vendors.value = [];
    errorMessage.value = formatRecordErrorMessage(error);
  }
}

async function handleSubmit() {
  const chequeId = typeof route.params.id === "string" ? route.params.id : "";

  statusMessage.value = "";
  errorMessage.value = "";
  errors.value = validateChequeForm(form.value);

  if (hasChequeErrors(errors.value)) {
    return;
  }

  isSubmitting.value = true;

  try {
    const record = await updateCheque(chequeId, buildChequePayload(form.value));
    statusMessage.value = `付款更新成功：${record.id}`;
    ElMessage.success(statusMessage.value);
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
