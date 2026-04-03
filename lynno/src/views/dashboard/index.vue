<template>
  <div class="dashboard-home">
    <section class="card dashboard-home__panel">
      <div class="dashboard-home__actions">
        <el-button type="primary" @click="router.push('/invoices/create')">建立發票</el-button>
        <el-button @click="router.push('/invoices')">查看發票</el-button>
      </div>
    </section>

    <el-alert v-if="statusMessage" :closable="false" type="warning" class="status-banner">
      {{ statusMessage }}
    </el-alert>

    <section class="stats-grid">
      <StatCard label="全部發票" :value="isLoading ? '-' : stats.totalInvoiceCount" tone="blue" />
      <StatCard label="本月開立" :value="isLoading ? '-' : stats.currentMonthInvoiceCount" tone="green" />
      <StatCard label="全部廠商" :value="isLoading ? '-' : stats.totalVendorCount" tone="amber" />
    </section>

    <section class="card dashboard-home__panel">
      <div class="shortcut-grid">
        <RouterLink v-for="action in actions" :key="action.path" :to="action.path" class="shortcut-card">
          <div class="shortcut-card__title">{{ action.title }}</div>
          <div class="shortcut-card__text">{{ action.description }}</div>
        </RouterLink>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";

import { listInvoices } from "@/api/modules/invoice";
import { useVendorStore } from "@/stores/vendor";
import type { InvoiceRecord } from "@/typings/business/invoice";
import type { VendorRecord } from "@/typings/business/vendor";
import { buildDashboardStats, buildDashboardStatusMessage } from "@/utils/business/dashboard";
import { getCurrentYearMonth } from "@/utils/business/invoice";
import StatCard from "./components/StatCard.vue";

const router = useRouter();
const vendorStore = useVendorStore();

const invoices = ref<InvoiceRecord[]>([]);
const vendors = ref<VendorRecord[]>([]);
const isLoading = ref(true);
const statusMessage = ref("");

const actions = [
  {
    path: "/invoices",
    title: "發票管理",
    description: "查詢、排序與批次刪除既有發票。"
  },
  {
    path: "/invoices/create",
    title: "建立發票",
    description: "用搜尋式廠商欄位快速新增一筆新發票。"
  },
  {
    path: "/vendors",
    title: "廠商管理",
    description: "維護廠商主檔，保持發票資料對應一致。"
  }
];

const stats = computed(() => buildDashboardStats(invoices.value, vendors.value, getCurrentYearMonth()));

async function loadDashboard() {
  isLoading.value = true;

  const [invoiceResult, vendorResult] = await Promise.allSettled([listInvoices(), vendorStore.fetchVendors("name")]);

  const invoicesFailed = invoiceResult.status === "rejected";
  const vendorsFailed = vendorResult.status === "rejected";

  invoices.value = invoiceResult.status === "fulfilled" ? invoiceResult.value : [];
  vendors.value = vendorResult.status === "fulfilled" ? vendorResult.value : [];
  statusMessage.value = buildDashboardStatusMessage({ invoicesFailed, vendorsFailed });
  isLoading.value = false;
}

onMounted(loadDashboard);
</script>
