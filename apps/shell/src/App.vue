<script setup lang="ts">
import { ElButton, ElMessage, ElMessageBox } from 'element-plus'
import { nextTick } from 'vue'
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { leaveGuards } from './leave-guards'
import SaveErrorNotice from './SaveErrorNotice.vue'
import { episodeRepository } from './storage'

const router = useRouter()
const { unreadable } = episodeRepository

async function restore() {
  // 先離開子站再寫入：子站卸載時可能會存下最後的輸入，要讓它發生在還原之前。
  await leaveGuards.withoutAsking(() => router.push('/'))
  await nextTick()
  episodeRepository.restore()
  ElMessage.success('已還原示範資料')
}

async function confirmRestore() {
  try {
    await ElMessageBox.confirm(
      '還原後，三集示範資料會回到最初的內容，你的修改都會清掉。要還原嗎？',
      '還原示範資料',
      { confirmButtonText: '確定', cancelButtonText: '取消', type: 'warning' },
    )
  } catch {
    return
  }
  await restore()
}
</script>

<template>
  <main v-if="unreadable" class="unreadable" role="alert">
    <p>瀏覽器裡的資料讀不出來，還原示範資料後就能繼續使用。</p>
    <ElButton type="primary" @click="restore">還原示範資料</ElButton>
  </main>
  <template v-else>
    <SaveErrorNotice />
    <header class="site-header">
      <RouterLink to="/">Podcast 製作台</RouterLink>
      <ElButton @click="confirmRestore">還原示範資料</ElButton>
    </header>
    <main>
      <RouterView v-slot="{ Component, route }">
        <component :is="Component" :key="String(route.params.id)" />
      </RouterView>
    </main>
  </template>
</template>

<style>
body {
  margin: 0;
  background: #f5f6f8;
  color: #1f2329;
  font-family: system-ui, 'PingFang TC', 'Microsoft JhengHei', sans-serif;
}

main,
.site-header {
  box-sizing: border-box;
  max-width: 992px;
  margin: 0 auto;
  padding: 24px 16px;
}

.site-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 0;
}

.site-header a {
  color: inherit;
  font-weight: 600;
  text-decoration: none;
}

.unreadable {
  padding-top: 96px;
  text-align: center;
}
</style>
