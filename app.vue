<script setup lang="ts">
const {
  authenticated, activeTab, tabs, toast, copied, copyToast, entered, dark, streamStatus,
  logout, toggleTheme, onMountedDashboard, cleanup,
} = useDashboard()

onMounted(onMountedDashboard)
onUnmounted(cleanup)
</script>

<template>
  <div class="page" :class="{ in: entered }">
    <LoginCard v-if="!authenticated" />

    <div v-else class="wrap">
      <div class="topbar">
        <div>
          <h1>Video Generator</h1>
          <p class="sub">Naskah → render video via GitHub Actions → pantau status real-time.</p>
          <p class="conn" :class="streamStatus" :title="`Koneksi status: ${streamStatus}`">
            <i></i>{{ streamStatus === 'live' ? 'Live' : streamStatus === 'reconnecting' ? 'Menghubungkan ulang...' : 'Offline' }}
          </p>
        </div>
        <div class="top-actions">
          <button
            class="logout" :title="dark ? 'Mode terang' : 'Mode gelap'"
            :aria-label="dark ? 'Mode terang' : 'Mode gelap'" @click="toggleTheme"
          >{{ dark ? '☀' : '☾' }}</button>
          <button class="logout" @click="logout">Keluar</button>
        </div>
      </div>

      <div class="grid" :data-tab="activeTab">
        <GenerateForm />
        <StatusPanel />
        <JobList />
        <VideoList />
        <SettingsPanel />
      </div>

      <nav class="mobile-tabs" aria-label="Navigasi dashboard">
        <button
          v-for="tab in tabs" :key="tab.id"
          :class="{ active: activeTab === tab.id }"
          :aria-current="activeTab === tab.id ? 'page' : undefined"
          @click="activeTab = tab.id"
        >
          <span>{{ tab.icon }}</span>{{ tab.label }}
        </button>
      </nav>
    </div>

    <PreviewDialog />

    <Transition name="fade">
      <div v-if="toast" class="toast" :class="toast.kind" role="status" aria-live="polite">
        <span class="toast-body">{{ toast.text }}</span>
        <button
          class="toast-copy" type="button"
          :title="copied ? 'Tersalin' : 'Salin pesan'" :aria-label="copied ? 'Tersalin' : 'Salin pesan'"
          @click="copyToast"
        >{{ copied ? '✓' : '⧉' }}</button>
      </div>
    </Transition>
  </div>
</template>
