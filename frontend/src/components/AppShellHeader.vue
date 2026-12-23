<template>
  <div class="app-shell-header">
    <h1 class="app-shell-header__title">{{ pageTitle }}</h1>
    <div class="app-shell-header__right">
      <BikiniBottomStage />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";

import BikiniBottomStage from "@/components/BikiniBottomStage.vue";

const route = useRoute();

const pageTitle = computed(() =>
  typeof route.meta.title === "string" ? route.meta.title : "Lynno"
);
</script>
