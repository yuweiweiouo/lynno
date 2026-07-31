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
        path: "vip-vendors",
        name: "vip-vendor-management",
        component: () => import("@/views/vip-vendors/index.vue"),
        meta: {
          title: "VIP 合約廠商",
          menu: true
        }
      },
      {
        path: "vip-vendors/contracts/create",
        name: "vip-contract-create",
        component: () => import("@/views/vip-vendors/contracts/create.vue"),
        meta: {
          title: "建立合約",
          menu: false
        }
      },
      {
        path: "vip-vendors/contracts/:id/edit",
        name: "vip-contract-edit",
        component: () => import("@/views/vip-vendors/contracts/edit.vue"),
        meta: {
          title: "編輯合約",
          menu: false
        }
      },
      {
        path: "vip-vendors/cheques/create",
        name: "vip-cheque-create",
        component: () => import("@/views/vip-vendors/cheques/create.vue"),
        meta: {
          title: "建立支票",
          menu: false
        }
      },
      {
        path: "vip-vendors/cheques/:id/edit",
        name: "vip-cheque-edit",
        component: () => import("@/views/vip-vendors/cheques/edit.vue"),
        meta: {
          title: "編輯支票",
          menu: false
        }
      },
      {
        path: "vip-vendors/sales-orders/create",
        name: "vip-sales-order-create",
        component: () => import("@/views/vip-vendors/sales-orders/create.vue"),
        meta: {
          title: "建立銷貨單",
          menu: false
        }
      },
      {
        path: "vip-vendors/sales-orders/:id/edit",
        name: "vip-sales-order-edit",
        component: () => import("@/views/vip-vendors/sales-orders/edit.vue"),
        meta: {
          title: "編輯銷貨單",
          menu: false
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
        path: "invoices/:id/edit",
        name: "invoice-edit",
        component: () => import("@/views/invoices/edit.vue"),
        meta: {
          title: "編輯發票",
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
