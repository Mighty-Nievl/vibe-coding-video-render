<script setup lang="ts">
const {
  current, progress, steps, currentSteps, failure, badgeClass, badgeText,
  retry, busy, refreshingStatus, refreshCurrent,
} = useDashboard()
</script>

<template>
  <div class="card" data-tab="status">
    <h2>Status render</h2>
    <Transition name="fade" mode="out-in">
      <div v-if="!current" key="empty" class="empty">Belum ada job.</div>
      <div v-else key="job">
        <div class="title"><span class="title-text">{{ current.title || 'Video' }}</span> <span :class="badgeClass(current)">{{ badgeText(current) }}</span></div>
        <div class="meta">Run {{ current.id }}</div>
        <div class="progress"><div class="progress-fill" :style="{ '--value': progress }"></div></div>
        <div class="steps">
          <span v-for="s in steps" :key="s.label" :class="{ on: s.on }">{{ s.label }}</span>
        </div>

        <div v-if="currentSteps.length" class="acc-step-list status-steps">
          <div
            v-for="(s, si) in currentSteps" :key="si" class="acc-step-row"
            :class="{ done: s.done, running: s.running, failed: s.failed }"
          >
            <span class="step-icon">{{ stepIcon(s) }}</span>
            <span class="step-name">{{ s.name }}</span>
            <span class="step-time">{{ stepDuration(s) }}</span>
          </div>
        </div>

        <p v-if="failure" class="status err-text">Gagal: {{ failure }}</p>
        <p v-else class="status">
          {{ current.status === 'completed' ? 'Render selesai. Cek daftar Video.' : 'Render berjalan...' }}
        </p>
        <div class="panel-actions">
          <a :href="current.html_url" target="_blank" rel="noopener">Buka GitHub Actions ↗</a>
          <span class="status-actions">
            <button
              class="icon-btn retry-btn" :disabled="refreshingStatus"
              title="Muat ulang status" aria-label="Muat ulang status" @click="refreshCurrent"
            >
              <span :class="{ spin: refreshingStatus }">↻</span> Segarkan
            </button>
            <button
              v-if="current.status === 'completed'" class="icon-btn retry-btn"
              :disabled="busy" @click="retry(current)"
            >
              ↻ Ulangi
            </button>
          </span>
        </div>
      </div>
    </Transition>
  </div>
</template>
