<template>
  <div class="dashboard-page">
    <el-alert v-if="statusMessage" :closable="false" type="success" class="status-banner">
      {{ statusMessage }}
    </el-alert>
    <el-alert v-if="errorMessage" :closable="false" type="error" class="status-banner">
      {{ errorMessage }}
    </el-alert>

    <ContractForm
      v-model:form="form"
      title="編輯合約"
      submit-text="儲存合約"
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

import { getContract, listContracts, updateContract } from "@/api/modules/vip";
import { useVendorStore } from "@/stores/vendor";
import type { ContractFormErrors, ContractFormState } from "@/typings/business/vip";
import type { VendorRecord } from "@/typings/business/vendor";
import { formatRecordErrorMessage } from "@/utils/business/invoice";
import {
  buildContractPayload,
  createDefaultContractErrors,
  createDefaultContractForm,
  filterVipVendors,
  hasContractErrors,
  validateContractForm
} from "@/utils/business/vip";
import ContractForm from "../components/ContractForm.vue";

const route = useRoute();
const router = useRouter();
const vendorStore = useVendorStore();

const form = ref<ContractFormState>(createDefaultContractForm());
const errors = ref<ContractFormErrors>(createDefaultContractErrors());
const vendors = ref<VendorRecord[]>([]);
const isSubmitting = ref(false);
const statusMessage = ref("");
const errorMessage = ref("");

async function loadData() {
  const contractId = typeof route.params.id === "string" ? route.params.id : "";

  try {
    const [records, contractRecords, contract] = await Promise.all([
      vendorStore.fetchVendors("name", true),
      listContracts(),
      getContract(contractId)
    ]);
    vendors.value = filterVipVendors(records, contractRecords);

    const vendor = vendors.value.find((item) => item.id === contract.vendor);
    form.value = {
      vendor: vendor?.name ?? "",
      vendorId: contract.vendor,
      amount: contract.amount ?? null,
      startedAt: contract.startedAt?.slice(0, 10) ?? ""
    };
  } catch (error) {
    vendors.value = [];
    errorMessage.value = formatRecordErrorMessage(error);
  }
}

async function handleSubmit() {
  const contractId = typeof route.params.id === "string" ? route.params.id : "";

  statusMessage.value = "";
  errorMessage.value = "";
  errors.value = validateContractForm(form.value);

  if (hasContractErrors(errors.value)) {
    return;
  }

  isSubmitting.value = true;

  try {
    const record = await updateContract(contractId, buildContractPayload(form.value));
    statusMessage.value = `合約更新成功：${record.id}`;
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
