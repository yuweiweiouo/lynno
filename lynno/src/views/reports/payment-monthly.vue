<template>
  <div class="dashboard-page">
    <div class="card table-search">
      <el-form :model="filters">
        <div class="filter-grid search-grid report-search-grid">
          <el-form-item label="付款月份區間" :error="filterError">
            <el-date-picker
              v-model="filters.paidMonthRange"
              type="monthrange"
              value-format="YYYY-MM"
              start-placeholder="開始月份"
              end-placeholder="結束月份"
            />
          </el-form-item>

          <el-form-item label="廠商">
            <el-select v-model="filters.vendorId" placeholder="全部">
              <el-option label="全部" value="" />
              <el-option v-for="vendor in vendors" :key="vendor.id" :label="vendor.name" :value="vendor.id" />
            </el-select>
          </el-form-item>

          <div class="operation">
            <el-button type="primary" @click="generateReport">產生報表</el-button>
            <el-button @click="resetFilters">重置</el-button>
          </div>
        </div>
      </el-form>
    </div>

    <el-alert v-if="errorMessage" :closable="false" type="error" class="status-banner">
      {{ errorMessage }}
    </el-alert>

    <div class="card table-main">
      <div class="table-header">
        <div class="header-button-lf">
          <span class="page-toolbar__summary">付款月份統計</span>
        </div>
      </div>

      <el-empty v-if="!reportRows.length" description="請先選擇付款月份區間後產生報表。" />

      <template v-else>
        <div class="card content-box report-chart-card">
          <EChartBar :option="chartOption" />
        </div>
        <el-table :data="reportRows" class="geeker-table">
          <el-table-column prop="month" label="付款月份" min-width="180" />
          <el-table-column label="付款總金額" min-width="180">
            <template #default="{ row }">
              {{ formatCurrency(row.totalPrice) }}
            </template>
          </el-table-column>
        </el-table>        
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";

import EChartBar from "@/components/EChartBar.vue";
import { listInvoices } from "@/api/modules/invoice";
import { useVendorStore } from "@/stores/vendor";
import type { InvoiceRecord } from "@/typings/business/invoice";
import type { VendorRecord } from "@/typings/business/vendor";
import { formatCurrency, formatRecordErrorMessage } from "@/utils/business/invoice";
import {
  buildPaymentMonthlyChartOption,
  buildPaymentMonthlyReport,
  createDefaultPaymentMonthlyReportFilters,
  validatePaymentMonthlyReportFilters,
  type PaymentMonthlyReportFilters,
  type PaymentMonthlyReportRow
} from "@/utils/business/report";

const invoices = ref<InvoiceRecord[]>([]);
const vendors = ref<VendorRecord[]>([]);
const filters = ref<PaymentMonthlyReportFilters>(createDefaultPaymentMonthlyReportFilters());
const reportRows = ref<PaymentMonthlyReportRow[]>([]);
const errorMessage = ref("");
const filterError = ref("");
const vendorStore = useVendorStore();

const chartOption = computed(() =>
  buildPaymentMonthlyChartOption(reportRows.value, invoices.value, vendors.value, filters.value)
);

async function loadData() {
  errorMessage.value = "";

  try {
    const [invoiceList, vendorList] = await Promise.all([listInvoices(), vendorStore.fetchVendors("name")]);
    invoices.value = invoiceList;
    vendors.value = vendorList;
  } catch (error) {
    errorMessage.value = formatRecordErrorMessage(error);
  }
}

function generateReport() {
  filterError.value = validatePaymentMonthlyReportFilters(filters.value);

  if (filterError.value) {
    reportRows.value = [];
    return;
  }

  reportRows.value = buildPaymentMonthlyReport(invoices.value, filters.value);
}

function resetFilters() {
  filters.value = createDefaultPaymentMonthlyReportFilters();
  filterError.value = "";
  reportRows.value = [];
}

onMounted(loadData);
</script>
