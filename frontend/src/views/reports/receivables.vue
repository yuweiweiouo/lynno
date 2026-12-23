<template>
  <div class="dashboard-page receivable-report-page">
    <div class="card table-search">
      <el-form :model="filters" label-position="left" label-width="100px">
        <div class="filter-grid search-grid receivable-report-page__search-grid">
          <el-form-item label="統計至">
            <el-date-picker
              v-model="filters.asOfDate"
              type="date"
              value-format="YYYY-MM-DD"
              clearable
              placeholder="不限制日期"
            />
          </el-form-item>

          <el-form-item label="廠商狀態">
            <el-segmented v-model="filters.vendorStatus" :options="vendorStatusOptions" class="receivable-report-page__segmented" />
          </el-form-item>

          <el-form-item label="額度狀態">
            <el-segmented v-model="filters.balanceStatus" :options="balanceStatusOptions" class="receivable-report-page__segmented" />
          </el-form-item>

          <el-form-item label="廠商關鍵字">
            <el-input v-model="filters.keyword" clearable placeholder="輸入廠商名稱" />
          </el-form-item>

          <div class="operation">
            <el-button @click="resetFilters">重置</el-button>
            <el-button :loading="isLoading" @click="loadData">重新整理</el-button>
          </div>
        </div>
      </el-form>
    </div>

    <el-alert v-if="errorMessage" :closable="false" type="error" class="status-banner">
      {{ errorMessage }}
    </el-alert>

    <div class="receivable-report-page__summary-grid">
      <div class="card content-box receivable-report-page__summary-card">
        <span class="receivable-report-page__summary-label">VIP 廠商數</span>
        <strong class="receivable-report-page__summary-value">{{ summary.vendorCount }}</strong>
        <span
          class="receivable-report-page__summary-hint"
          :class="{ 'receivable-report-page__summary-hint--danger': summary.insufficientCount > 0 }"
        >
          額度不足 {{ summary.insufficientCount }} 家
        </span>
      </div>

      <div class="card content-box receivable-report-page__summary-card">
        <span class="receivable-report-page__summary-label">淨餘額合計</span>
        <strong
          class="receivable-report-page__summary-value"
          :class="{ 'receivable-report-page__summary-value--danger': summary.balanceTotal < 0 }"
        >
          {{ formatCurrency(summary.balanceTotal) }}
        </strong>
        <span class="receivable-report-page__summary-hint">付款總額 - 銷貨單總額</span>
      </div>

      <div class="card content-box receivable-report-page__summary-card">
        <span class="receivable-report-page__summary-label">付款總額合計</span>
        <strong class="receivable-report-page__summary-value">{{ formatCurrency(summary.paidTotal) }}</strong>
        <span class="receivable-report-page__summary-hint">{{ filters.asOfDate ? `截至 ${filters.asOfDate}` : "全部累計" }}</span>
      </div>

      <div class="card content-box receivable-report-page__summary-card">
        <span class="receivable-report-page__summary-label">銷貨單總額合計</span>
        <strong class="receivable-report-page__summary-value">{{ formatCurrency(summary.salesTotal) }}</strong>
        <span class="receivable-report-page__summary-hint">{{ filters.asOfDate ? `截至 ${filters.asOfDate}` : "全部累計" }}</span>
      </div>

      <div class="card content-box receivable-report-page__summary-card">
        <span class="receivable-report-page__summary-label">合約總額合計</span>
        <strong class="receivable-report-page__summary-value">{{ formatCurrency(summary.contractTotal) }}</strong>
        <span class="receivable-report-page__summary-hint">簽約金額參考</span>
      </div>
    </div>

    <div class="card table-main">
      <div class="table-header">
        <div class="header-button-lf">
          <span class="page-toolbar__summary">
            應收額度總覽（{{ filters.asOfDate ? `統計至 ${filters.asOfDate}` : "不限制日期" }}，預設依目前餘額由小到大排序）
          </span>
        </div>
      </div>

      <el-empty v-if="!isLoading && !reportRows.length" description="目前沒有符合條件的 VIP 合約廠商資料。" />

      <template v-else>
        <div v-if="reportRows.length" class="card content-box report-chart-card receivable-report-page__chart">
          <EChartBar :option="chartOption" />
        </div>

        <el-table :data="reportRows" row-key="vendorId" class="geeker-table" :default-sort="{ prop: 'balance', order: 'ascending' }">
          <el-table-column prop="vendorName" label="廠商名稱" min-width="200">
            <template #default="{ row }">
              <div class="receivable-report-page__vendor-cell">
                <span>{{ row.vendorName }}</span>
                <el-tag v-if="!row.isVip" size="small" type="danger" effect="light">已終止合約</el-tag>
              </div>
            </template>
          </el-table-column>

          <el-table-column prop="balance" label="目前餘額" min-width="140" sortable>
            <template #default="{ row }">
              <strong :class="{ 'receivable-report-page__negative': row.balance < 0 }">
                {{ formatCurrency(row.balance) }}
              </strong>
            </template>
          </el-table-column>

          <el-table-column label="額度狀態" min-width="110">
            <template #default="{ row }">
              <el-tag v-if="row.status === 'insufficient'" size="small" type="danger" effect="light">額度不足</el-tag>
              <el-tag v-else-if="row.status === 'zero'" size="small" type="info" effect="light">已用完</el-tag>
              <el-tag v-else size="small" type="success" effect="light">充足</el-tag>
            </template>
          </el-table-column>

          <el-table-column prop="paidTotal" label="付款總額" min-width="130" sortable>
            <template #default="{ row }">
              {{ formatCurrency(row.paidTotal) }}
            </template>
          </el-table-column>

          <el-table-column prop="salesTotal" label="銷貨單總額" min-width="130" sortable>
            <template #default="{ row }">
              {{ formatCurrency(row.salesTotal) }}
            </template>
          </el-table-column>

          <el-table-column prop="contractTotal" label="合約總額" min-width="130" sortable>
            <template #default="{ row }">
              {{ formatCurrency(row.contractTotal) }}
            </template>
          </el-table-column>

          <el-table-column prop="unpaidContractTotal" label="合約未付額" min-width="130" sortable>
            <template #default="{ row }">
              {{ formatCurrency(row.unpaidContractTotal) }}
            </template>
          </el-table-column>

          <el-table-column label="操作" width="110" fixed="right">
            <template #default="{ row }">
              <el-button text type="primary" @click="openVendorDetail(row.vendorId)">查看明細</el-button>
            </template>
          </el-table-column>
        </el-table>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";

import { listCheques, listContracts, listSalesOrders } from "@/api/modules/vip";
import EChartBar from "@/components/EChartBar.vue";
import { useVendorStore } from "@/stores/vendor";
import type { VendorRecord } from "@/typings/business/vendor";
import type { ChequeRecord, ContractRecord, SalesOrderRecord } from "@/typings/business/vip";
import { formatCurrency, formatRecordErrorMessage } from "@/utils/business/invoice";
import {
  buildReceivableBalanceChartOption,
  buildReceivableReportRows,
  createDefaultReceivableReportFilters,
  summarizeReceivableReport,
  type ReceivableReportFilters
} from "@/utils/business/receivable-report";

const router = useRouter();
const vendorStore = useVendorStore();

const vendors = ref<VendorRecord[]>([]);
const contracts = ref<ContractRecord[]>([]);
const cheques = ref<ChequeRecord[]>([]);
const salesOrders = ref<SalesOrderRecord[]>([]);
const filters = ref<ReceivableReportFilters>(createDefaultReceivableReportFilters());
const isLoading = ref(true);
const errorMessage = ref("");

const vendorStatusOptions = [
  { label: "全部", value: "all" },
  { label: "合約中", value: "active" },
  { label: "已終止", value: "terminated" }
] as const;

const balanceStatusOptions = [
  { label: "全部", value: "all" },
  { label: "額度不足", value: "insufficient" },
  { label: "額度充足", value: "sufficient" }
] as const;

const reportRows = computed(() =>
  buildReceivableReportRows(vendors.value, contracts.value, cheques.value, salesOrders.value, filters.value)
);

const summary = computed(() => summarizeReceivableReport(reportRows.value));
const chartOption = computed(() => buildReceivableBalanceChartOption(reportRows.value));

async function loadData(): Promise<void> {
  isLoading.value = true;
  errorMessage.value = "";

  try {
    const [vendorList, contractList, chequeList, salesOrderList] = await Promise.all([
      vendorStore.fetchVendors("name", true),
      listContracts(),
      listCheques(),
      listSalesOrders()
    ]);

    vendors.value = vendorList;
    contracts.value = contractList;
    cheques.value = chequeList;
    salesOrders.value = salesOrderList;
  } catch (error) {
    errorMessage.value = formatRecordErrorMessage(error);
  } finally {
    isLoading.value = false;
  }
}

function resetFilters(): void {
  filters.value = createDefaultReceivableReportFilters();
}

function openVendorDetail(vendorId: string): void {
  const query: Record<string, string> = {
    selectedVendorId: vendorId
  };

  if (filters.value.asOfDate) {
    query.asOfDate = filters.value.asOfDate;
  }

  router.push({ path: "/vip-vendors", query });
}

onMounted(loadData);
</script>

<style scoped>
.receivable-report-page__search-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.receivable-report-page__segmented {
  width: 100%;
}

.receivable-report-page__summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
}

.receivable-report-page__summary-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.receivable-report-page__summary-label {
  color: var(--el-text-color-secondary);
  font-size: 13px;
}

.receivable-report-page__summary-value {
  font-size: 26px;
  line-height: 1.2;
}

.receivable-report-page__summary-value--danger,
.receivable-report-page__negative {
  color: var(--el-color-danger, #f56c6c);
}

.receivable-report-page__summary-hint {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.receivable-report-page__summary-hint--danger {
  color: var(--el-color-danger, #f56c6c);
  font-weight: 500;
}

.receivable-report-page__chart {
  margin-top: 0;
  margin-bottom: 16px;
}

.receivable-report-page__vendor-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

@media (max-width: 1200px) {
  .receivable-report-page__search-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .receivable-report-page__search-grid {
    grid-template-columns: 1fr;
  }
}
</style>
