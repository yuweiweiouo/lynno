import type { RouteRecordRaw } from "vue-router";

export const staticRouter: RouteRecordRaw[] = [
  {
    path: "/",
    component: () => import("@/layouts/index.vue"),
    children: [
      {
        path: "",
        name: "dashboard",
        component: () => import("@/views/dashboard/index.vue"),
        meta: {
          title: "主控版",
          menu: true
        }
      },
      {
        path: "invoices",
        name: "invoice-management",
        component: () => import("@/views/invoices/index.vue"),
        meta: {
          title: "發票管理",
          menu: true
        }
      },
      {
        path: "invoices/create",
        name: "invoice-create",
        component: () => import("@/views/invoices/create.vue"),
        meta: {
          title: "建立發票",
          menu: false
        }
      },
      {
        path: "reports/payment-monthly",
        name: "payment-monthly-report",
        component: () => import("@/views/reports/payment-monthly.vue"),
        meta: {
          title: "統計報表",
          menu: true
        }
      },
      {
        path: "vendors",
        name: "vendor-management",
        component: () => import("@/views/vendors/index.vue"),
        meta: {
          title: "廠商管理",
          menu: true
        }
      }
    ]
  }
];
