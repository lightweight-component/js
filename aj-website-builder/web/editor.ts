import { createApp } from 'vue';
import ViewUIPlus from 'view-ui-plus';
import simplified from 'view-ui-plus/dist/locale/zh-CN.js';
import traditional from 'view-ui-plus/dist/locale/zh-TW.js';
import english from 'view-ui-plus/dist/locale/en-US.js';
import 'view-ui-plus/dist/styles/viewuiplus.css';
import 'font-awesome/css/font-awesome.css';
import { initLanguage, languagePlugin } from './i18n/index.ts';
import Editor from './Editor.vue';
import './style.less';

// 让下拉框、拾色器等内置文案跟随工作台语言。
languagePlugin.global.mergeLocaleMessage('zh-CN', simplified);
languagePlugin.global.mergeLocaleMessage('zh-TW', traditional);
languagePlugin.global.mergeLocaleMessage('en-US', english);
initLanguage();
createApp(Editor).use(languagePlugin).use(ViewUIPlus, { i18n: languagePlugin }).mount('#app');
