<template>
  <el-container class="layout">
    <el-aside>
      <div class="aside-box" style="width: 210px">
        <div class="logo flx-center">
          <span class="logo-mark">L</span>
          <span class="logo-text">Lynno</span>
        </div>
        <el-scrollbar>
          <el-menu :default-active="activePath" router>
            <template v-for="(section, index) in menuSections" :key="section.group || index">
              <el-menu-item-group v-if="section.group" :title="section.group">
                <el-menu-item v-for="menuItem in section.items" :key="menuItem.path" :index="menuItem.path">
                  {{ menuItem.title }}
                </el-menu-item>
              </el-menu-item-group>
              <template v-else>
                <el-menu-item v-for="menuItem in section.items" :key="menuItem.path" :index="menuItem.path">
                  {{ menuItem.title }}
                </el-menu-item>
              </template>
            </template>
          </el-menu>
        </el-scrollbar>
        <div class="sidebar-poster" aria-hidden="true">
          <img :src="sidebarPoster" alt="" class="sidebar-poster__image" />
        </div>
      </div>
    </el-aside>
    <el-container>
      <el-header>
        <AppShellHeader />
      </el-header>
      <el-main>
        <RouterView />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { RouterView, useRoute } from "vue-router";

import AppShellHeader from "@/components/AppShellHeader.vue";
import sidebarPoster from "@/assets/sidebar-poster.png";
import { staticRouter } from "@/routers/modules/staticRouter";

const route = useRoute();

type MenuItem = {
  path: string;
  title: string;
  group: string;
};

type MenuSection = {
  group: string;
  items: MenuItem[];
};

const menuSections = computed<MenuSection[]>(() => {
  const items: MenuItem[] = (staticRouter[0]?.children ?? [])
    .filter((childRoute) => childRoute.meta?.menu !== false)
    .map((childRoute) => ({
      path: childRoute.path ? `/${childRoute.path}` : "/",
      title: typeof childRoute.meta?.title === "string" ? childRoute.meta.title : childRoute.name?.toString() ?? "Untitled",
      group: typeof childRoute.meta?.group === "string" ? childRoute.meta.group : ""
    }));

  const sections: MenuSection[] = [];

  for (const item of items) {
    const lastSection = sections[sections.length - 1];

    if (lastSection && lastSection.group === item.group) {
      lastSection.items.push(item);
    } else {
      sections.push({
        group: item.group,
        items: [item]
      });
    }
  }

  return sections;
});
const activePath = computed(() => route.path);
</script>
