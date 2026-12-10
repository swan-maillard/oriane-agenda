import { createPinia } from 'pinia'
import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router'
import '@fontsource-variable/nunito/wght.css'
import { installAutoLock } from './data/lock/autoLock'
import { installSaveFlush } from './data/save'
import { installLockGuard } from './router/guard'
import './styles/base.scss'

const app = createApp(App).use(createPinia())
installLockGuard(router)
installSaveFlush()
installAutoLock()
app.use(router).mount('#app')
