<template>
  <div class="card table-search">
    <el-form :model="draftFilters">
      <div class="filter-grid search-grid">
        <el-form-item label="搜尋">
          <el-input v-model="draftFilters.keyword" clearable placeholder="廠商、發票號碼或備註" />
        </el-form-item>

        <el-form-item label="廠商篩選">
          <el-select v-model="draftFilters.vendorId" clearable placeholder="全部廠商">
            <el-option v-for="vendor in vendorOptions" :key="vendor.id" :label="vendor.name" :value="vendor.id" />
          </el-select>
        </el-form-item>

        <el-form-item label="開立月份">
          <el-date-picker
            v-model="draftFilters.invoicedMonthRange"
            type="monthrange"
            value-format="YYYY-MM"
            start-placeholder="開始月份"
            end-placeholder="結束月份"
          />
        </el-form-item>

        <el-form-item label="付款月份">
          <el-date-picker
            v-model="draftFilters.paidMonthRange"
            type="monthrange"
            value-format="YYYY-MM"
            start-placeholder="開始月份"
            end-placeholder="結束月份"
          />
        </el-form-item>

        <el-form-item label="建立月份">
          <el-date-picker
            v-model="draftFilters.createdMonthRange"
            type="monthrange"
            value-format="YYYY-MM"
            start-placeholder="開始月份"
            end-placeholder="結束月份"
          />
        </el-form-item>

        <div class="operation">
          <el-button native-type="button" type="primary" @click="submitSearch">搜尋</el-button>
          <el-button native-type="button" @click="resetSearch">重置</el-button>
        </div>
      </div>
    </el-form>
  </div>
</template>

<script setup lang="ts">
import { reactive, watch } from "vue";

import type { InvoiceListFilters } from "@/typings/business/invoice";
import { createDefaultInvoiceFilters } from "@/utils/business/invoice";
import type { VendorRecord } from "@/typings/business/vendor";

const props = defineProps<{
  modelValue: InvoiceListFilters;
  vendorOptions: VendorRecord[];
}>();

const emit = defineEmits<{
  "update:modelValue": [value: InvoiceListFilters];
  search: [value: InvoiceListFilters];
  reset: [value: InvoiceListFilters];
}>();

const draftFilters = reactive<InvoiceListFilters>({
  ...props.modelValue,
  invoicedMonthRange: [...props.modelValue.invoicedMonthRange],
  paidMonthRange: [...props.modelValue.paidMonthRange],
  createdMonthRange: [...props.modelValue.createdMonthRange]
});

watch(
  () => props.modelValue,
  value => {
    draftFilters.keyword = value.keyword;
    draftFilters.vendorId = value.vendorId;
    draftFilters.invoicedMonthRange = [...value.invoicedMonthRange];
    draftFilters.paidMonthRange = [...value.paidMonthRange];
    draftFilters.createdMonthRange = [...value.createdMonthRange];
    draftFilters.sortOption = value.sortOption;
  },
  { deep: true }
);

function submitSearch() {
  const nextFilters = {
    ...draftFilters,
    invoicedMonthRange: [...draftFilters.invoicedMonthRange],
    paidMonthRange: [...draftFilters.paidMonthRange],
    createdMonthRange: [...draftFilters.createdMonthRange]
  };

  emit("update:modelValue", nextFilters);
  emit("search", nextFilters);
}

function resetSearch() {
  const resetFilters = createDefaultInvoiceFilters();

  draftFilters.keyword = resetFilters.keyword;
  draftFilters.vendorId = resetFilters.vendorId;
  draftFilters.invoicedMonthRange = [...resetFilters.invoicedMonthRange];
  draftFilters.paidMonthRange = [...resetFilters.paidMonthRange];
  draftFilters.createdMonthRange = [...resetFilters.createdMonthRange];
  draftFilters.sortOption = resetFilters.sortOption;

  emit("update:modelValue", resetFilters);
  emit("reset", resetFilters);
}
</script>
