<template>
  <div class="card stat-card" :class="`stat-card--${tone}`">
    <div class="stat-card__head">
      <p class="stat-card__label">{{ label }}</p>
      <span class="stat-card__dot" />
    </div>
    <p class="stat-card__value">{{ value }}</p>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    label: string;
    value: string | number;
    tone?: "blue" | "green" | "amber";
  }>(),
  {
    tone: "blue"
  }
);
</script>
