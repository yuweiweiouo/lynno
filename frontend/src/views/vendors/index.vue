<template>
  <div class="table-box">

    <el-alert v-if="statusMessage" :closable="false" type="success" class="status-banner">
      {{ statusMessage }}
    </el-alert>
    <el-alert v-if="errorMessage" :closable="false" type="error" class="status-banner">
      {{ errorMessage }}
    </el-alert>

    <div class="card table-main">
      <div class="table-header">
        <div class="header-button-lf">
          <el-button type="primary" @click="openCreateDialog">新增廠商</el-button>
          <el-button v-if="selectedVendors.length" type="danger" @click="handleBatchDelete">批次刪除</el-button>
        </div>
        <div class="header-button-ri">
          <span class="page-toolbar__summary">共 {{ vendors.length }} 筆廠商資料</span>
        </div>
      </div>

      <el-empty v-if="!isLoading && !vendors.length" description="目前沒有廠商資料。" />

      <el-table
        v-else
        ref="tableRef"
        v-loading="isLoading"
        :data="vendors"
        row-key="id"
        class="geeker-table"
        @selection-change="handleSelectionChange"
        @row-click="toggleRowSelection"
      >
        <el-table-column type="selection" width="54" />
        <el-table-column :label="columnLabel('name')" min-width="220">
          <template #default="{ row }">
            {{ row.name }}
          </template>
        </el-table-column>
        <el-table-column :label="columnLabel('isVip')" min-width="140">
          <template #default="{ row }">
            <el-tag :type="row.isVip ? 'warning' : 'info'" effect="light">
              {{ row.isVip ? "是" : "否" }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column :label="columnLabel('created')" min-width="180">
          <template #default="{ row }">
            {{ formatCreatedAt(row.created) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button text type="primary" @click.stop="openEditDialog(row)">編輯</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <VendorFormDialog
      :model-value="isDialogVisible"
      :mode="dialogMode"
      :name="dialogName"
      :is-vip="dialogIsVip"
      :submitting="isSubmitting"
      :error-message="dialogError"
      @close="closeDialog"
      @submit="handleDialogSubmit"
      @update:model-value="isDialogVisible = $event"
      @update:name="dialogName = $event"
      @update:is-vip="dialogIsVip = $event"
    />
  </div>
</template>

<script setup lang="ts">
import { ElMessage, ElMessageBox } from "element-plus";
import { onMounted, ref } from "vue";

import { createVendor, deleteVendor, listVendors, updateVendor } from "@/api/modules/vendor";
import { useVendorStore } from "@/stores/vendor";
import type { VendorRecord } from "@/typings/business/vendor";
import { formatCreatedAt, formatRecordErrorMessage } from "@/utils/business/invoice";
import { buildVendorDeleteMessage, buildVendorSuccessMessage, validateVendorName } from "@/utils/business/vendor";
import VendorFormDialog from "./components/VendorFormDialog.vue";
import { vendorColumns } from "./components/vendorColumns";

const tableRef = ref<{ toggleRowSelection: (row: VendorRecord) => void } | null>(null);
const vendorStore = useVendorStore();
const vendors = ref<VendorRecord[]>([]);
const selectedVendors = ref<VendorRecord[]>([]);
const isLoading = ref(true);
const isDialogVisible = ref(false);
const dialogMode = ref<"create" | "update">("create");
const dialogName = ref("");
const dialogIsVip = ref(false);
const dialogError = ref("");
const activeVendorId = ref("");
const isSubmitting = ref(false);
const statusMessage = ref("");
const errorMessage = ref("");

function columnLabel(key: string) {
  return vendorColumns.find((column) => column.key === key)?.label ?? key;
}

async function loadVendorList() {
  isLoading.value = true;
  errorMessage.value = "";

  try {
    vendors.value = await listVendors("-created");
  } catch (error) {
    errorMessage.value = formatRecordErrorMessage(error);
  } finally {
    isLoading.value = false;
  }
}

function handleSelectionChange(selection: VendorRecord[]) {
  selectedVendors.value = selection;
}

function toggleRowSelection(row: VendorRecord) {
  tableRef.value?.toggleRowSelection(row);
}

function openCreateDialog() {
  dialogMode.value = "create";
  dialogName.value = "";
  dialogIsVip.value = false;
  dialogError.value = "";
  activeVendorId.value = "";
  isDialogVisible.value = true;
}

function openEditDialog(vendor: VendorRecord) {
  dialogMode.value = "update";
  dialogName.value = vendor.name;
  dialogIsVip.value = vendor.isVip;
  dialogError.value = "";
  activeVendorId.value = vendor.id;
  isDialogVisible.value = true;
}

function closeDialog() {
  isDialogVisible.value = false;
  dialogError.value = "";
}

async function handleDialogSubmit() {
  dialogError.value = validateVendorName(dialogName.value);

  if (dialogError.value) {
    return;
  }

  isSubmitting.value = true;

  try {
    if (dialogMode.value === "create") {
      await createVendor({ name: dialogName.value.trim(), isVip: dialogIsVip.value });
    } else {
      await updateVendor(activeVendorId.value, { name: dialogName.value.trim(), isVip: dialogIsVip.value });
    }

    vendorStore.invalidateVendors();
    statusMessage.value = buildVendorSuccessMessage(dialogMode.value);
    ElMessage.success(statusMessage.value);
    closeDialog();
    await loadVendorList();
  } catch (error) {
    dialogError.value = formatRecordErrorMessage(error);
    ElMessage.error(dialogError.value);
  } finally {
    isSubmitting.value = false;
  }
}

async function handleBatchDelete() {
  if (!selectedVendors.value.length) {
    return;
  }

  try {
    await ElMessageBox.confirm(`確定要刪除 ${selectedVendors.value.length} 筆廠商嗎？`, "批次刪除", {
      type: "warning"
    });
  } catch {
    return;
  }

  try {
    await Promise.all(selectedVendors.value.map((vendor) => deleteVendor(vendor.id)));
    vendorStore.invalidateVendors();
    statusMessage.value = buildVendorDeleteMessage(selectedVendors.value.length);
    selectedVendors.value = [];
    ElMessage.success(statusMessage.value);
    await loadVendorList();
  } catch (error) {
    errorMessage.value = formatRecordErrorMessage(error);
    ElMessage.error(errorMessage.value);
  }
}

onMounted(loadVendorList);
</script>
