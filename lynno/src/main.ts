import { createApp } from "vue";
import ElementPlus from "element-plus";
import zhTw from "element-plus/es/locale/lang/zh-tw";
import "element-plus/dist/index.css";
import dayjs from "dayjs";
import "dayjs/locale/zh-tw";

import App from "./App.vue";
import { router } from "./routers";
import { pinia } from "./stores";
import "./styles/index.scss";

dayjs.locale("zh-tw");

const app = createApp(App);

app.use(pinia);
app.use(router);
app.use(ElementPlus, {
  locale: zhTw
});

app.mount("#app");
